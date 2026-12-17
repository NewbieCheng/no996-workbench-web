import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  LOCAL_HOME_PATH,
  LOCAL_REFERENCE_PAGES,
  LOCAL_TEAM_PAGES,
  localReferencePath,
  localTeamPath,
  planCompose,
  resolveLocalPath,
} from '../../../src/local/shell-model.ts'

function read(relative: string): string {
  return readFileSync(join(process.cwd(), relative), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function importsOf(source: string): string[] {
  const fromImports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!)
  const sideEffectImports = [...source.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
  return [...fromImports, ...sideEffectImports]
}

test('local entry only exposes the existing team demo pages', () => {
  assert.deepEqual([...LOCAL_TEAM_PAGES], ['control', 'team', 'memory', 'knowledge', 'projects'])
  for (const page of LOCAL_TEAM_PAGES) {
    assert.deepEqual(resolveLocalPath(localTeamPath(page)), { kind: 'page', page })
    assert.deepEqual(resolveLocalPath(`/workbench/${page}/`), { kind: 'page', page })
  }
  assert.equal(LOCAL_HOME_PATH, '/workbench/control')
})

test('local entry boot paths redirect to /workbench/control without old routes', () => {
  for (const path of ['/', '/workbench', '/workbench/', '/local.html', '/workbench/local.html', '/workbench/index.html']) {
    assert.deepEqual(resolveLocalPath(path), { kind: 'redirect', to: '/workbench/control' }, path)
  }
})

test('local entry exposes the original UI reference pages, excluding video platforms', () => {
  assert.deepEqual([...LOCAL_REFERENCE_PAGES], [
    'persona',
    'product-hub',
    'product-images',
    'template-posters',
    'poster-remake',
    'detail-page',
    'product-position',
    'titles',
    'video-script',
    'live-script',
    'xiaohongshu',
    'wechat-article',
    'moments',
    'voice',
    'digital-human',
    'extension',
    'account',
    'membership',
  ])
  for (const page of LOCAL_REFERENCE_PAGES) {
    assert.deepEqual(resolveLocalPath(localReferencePath(page)), { kind: 'page', page })
    assert.deepEqual(resolveLocalPath(`/workbench/${page}/`), { kind: 'page', page })
  }
})

test('old login, video platforms and unknown paths are not local routes', () => {
  for (const path of [
    '/login',
    '/workbench/login',
    '/workbench/home',
    '/workbench/ip-video',
    '/workbench/video-factory',
    '/workbench/control/extra',
    '/workbench/../login',
  ]) {
    assert.deepEqual(resolveLocalPath(path), { kind: 'not-found' }, path)
  }
})

test('blank compose input is ignored in every mode', () => {
  for (const chatting of [false, true]) {
    for (const assistantEnabled of [false, true]) {
      for (const assistantOpen of [false, true]) {
        assert.deepEqual(planCompose({ text: '  \n\t ', chatting, assistantEnabled, assistantOpen }), { kind: 'ignore' })
      }
    }
  }
})

test('local ordinary work notes become a trimmed draft only, never an automatic send', () => {
  const outcome = planCompose({
    text: '  把新品卖点整理成三条文案  ',
    chatting: false,
    assistantEnabled: true,
    assistantOpen: false,
  })
  assert.deepEqual(outcome, { kind: 'handoff', draft: '把新品卖点整理成三条文案' })
})

test('an open assistant panel suppresses the duplicate control-center submit', () => {
  const outcome = planCompose({
    text: '不要重复提交',
    chatting: false,
    assistantEnabled: true,
    assistantOpen: true,
  })
  assert.deepEqual(outcome, { kind: 'assistant-open' })
})

test('group chat and @member messages stay page-local demo messages', () => {
  assert.deepEqual(
    planCompose({ text: '@乔木 检查海报', chatting: true, assistantEnabled: true, assistantOpen: true }),
    { kind: 'demo-chat', text: '@乔木 检查海报' },
  )
  assert.deepEqual(
    planCompose({ text: '旧演示群聊', chatting: true, assistantEnabled: false, assistantOpen: false }),
    { kind: 'demo-chat', text: '旧演示群聊' },
  )
})

test('legacy non-local input still opens the demo plan confirmation', () => {
  assert.deepEqual(
    planCompose({ text: '排一下今天的工作', chatting: false, assistantEnabled: false, assistantOpen: false }),
    { kind: 'demo-plan' },
  )
})

test('local shell does not import or mount the old auth, task or login stack', () => {
  const localEntry = read('src/local/LocalWorkbench.tsx')
  const localMain = read('src/local/main.tsx')
  const localSources = [localEntry, localMain, read('src/local/shell-model.ts')]
  const forbidden = [
    'auth/AuthContext',
    'AuthProvider',
    'features/auth',
    'LoginPage',
    'services/workbench-tasks',
    'WorkbenchTaskProvider',
    'useWorkbenchAnnouncements',
    'features/tasks',
    'api/space',
    'api/announcements',
    'app/WorkbenchLayout',
    'App.tsx',
  ]
  for (const source of [localEntry, localMain]) {
    assert.ok(importsOf(source).length > 0)
  }
  for (const source of localSources) {
    const specifiers = importsOf(source)
    for (const specifier of specifiers) {
      for (const bad of forbidden) {
        assert.ok(!specifier.includes(bad), `unexpected local import ${specifier}`)
      }
    }
    assert.ok(!/\brequire\s*\(/.test(source), 'local modules are ESM only')
  }
  assert.ok(importsOf(localMain).includes('@/index.css'), 'local entry must load shared visual tokens/styles')
  assert.ok(importsOf(localMain).includes('@/i18n'), 'local entry must initialize i18n')
  assert.ok(importsOf(localMain).includes('./LocalWorkbench'))
  assert.ok(!importsOf(localEntry).some((specifier) => specifier.includes('WorkbenchLayout')))
})

test('local shell mounts exactly one D05 assistant panel and opens it through the frozen contract', () => {
  const localEntry = read('src/local/LocalWorkbench.tsx')
  assert.equal((localEntry.match(/<LocalAssistantPanel\b/g) ?? []).length, 1)
  assert.ok(!/launcher=\{false\}/.test(localEntry))
  assert.ok(localEntry.includes('<LocalAssistantProvider>'))
  assert.ok(localEntry.includes('useAssistantPanelOpen'))
  assert.ok(localEntry.includes('openAssistant({ draft })'))
  assert.ok(localEntry.includes("from '@/features/ai-assistant'"))
  assert.ok(!localEntry.includes('dangerouslySetInnerHTML'))
  assert.ok(!/fetch\s*\(|XMLHttpRequest|WebSocket/.test(localEntry), 'local shell itself must not call the network')
})

test('WorkbenchFrame is presentational and old WorkbenchLayout keeps its public call shape', () => {
  const frame = stripComments(read('src/app/WorkbenchFrame.tsx'))
  const layout = read('src/app/WorkbenchLayout.tsx')
  const frameImports = importsOf(frame)
  for (const specifier of frameImports) {
    assert.ok(!/AuthContext|workbench-tasks|useWorkbenchAnnouncements|AnnouncementDialog|TaskCenterDrawer|features\/tasks/.test(specifier), specifier)
  }
  assert.ok(!frame.includes('import.meta.env'), 'frame nav must come from explicit props, not env flags')
  assert.ok(!frame.includes('showTeamPages'), 'frame nav must come from explicit props, not the legacy env flag')
  assert.ok(layout.includes('<WorkbenchFrame'))
  assert.ok(/export default function WorkbenchLayout\(\{ onExit \}: \{ onExit: \(\) => void \}\)/.test(layout))
  assert.ok(layout.includes('useAuth()'), 'old layout keeps its auth wiring')
  assert.ok(layout.includes('showTeamPages'), 'old layout keeps the DEV/team-demo switch')
  assert.ok(layout.includes('WorkbenchConfigurationMenu allowAutoTheme={showTeamPages}'))
})

test('navigation keeps legacy showTeamPages semantics and adds an explicit local list', () => {
  const navigation = read('src/app/navigation.ts')
  assert.ok(
    navigation.includes("export const showTeamPages = import.meta.env.DEV || import.meta.env.MODE === 'team-demo'"),
    'legacy DEV/team-demo flag must stay unchanged',
  )
  assert.ok(navigation.includes('export const localWorkbenchNavigation = teamNavigation'))
  for (const page of LOCAL_TEAM_PAGES) {
    assert.ok(navigation.includes(`path: '/workbench/${page}'`), page)
  }
})

test('TeamHome keeps legacy demos and only hands ordinary local notes to the assistant', () => {
  const home = read('src/features/home/TeamHome.tsx')
  assert.ok(home.includes('onOpenAssistant?: (draft?: string) => void'))
  assert.ok(home.includes('assistantOpen?: boolean'))
  assert.ok(home.includes("import { planCompose } from '@/local/shell-model'"))
  assert.ok(home.includes('onOpenAssistant?.(outcome.draft)'))
  assert.ok(home.includes('handedOffRef.current = true'))
  assert.ok(home.includes("outcome.kind === 'demo-plan'"))
  assert.ok(home.includes('确认演示'))
  assert.ok(home.includes('本地演示不会执行实际指令'))
  assert.ok(home.includes("t('localDemoMentionHint')"))
  assert.ok(home.includes("t('localChatPlaceholderGroup')"))
  assert.ok(home.includes("t('localComposeOpenHint')"))
  assert.ok(!importsOf(home).some((specifier) => /AuthContext|services\/local-workbench|features\/ai-assistant|api\//.test(specifier)))
  assert.ok(!/fetch\s*\(|XMLHttpRequest|WebSocket/.test(home), 'TeamHome must not issue real requests')
})

test('TeamShortcuts keeps demo data in the browser and offers only real local pages', () => {
  const shortcuts = read('src/features/home/TeamShortcuts.tsx')
  assert.ok(shortcuts.includes('localDemo = false'))
  assert.ok(shortcuts.includes('localWorkbenchNavigation'))
  assert.ok(shortcuts.includes("t('localShortcutsHint')"))
  assert.ok(shortcuts.includes("'team-demo:pins'"))
  assert.ok(!/fetch\s*\(|XMLHttpRequest|WebSocket/.test(shortcuts))
})

test('new workbench locale keys exist in both languages', () => {
  const zh = JSON.parse(read('src/i18n/locales/zh-CN/workbench.json')) as Record<string, string>
  const en = JSON.parse(read('src/i18n/locales/en-US/workbench.json')) as Record<string, string>
  const keys = [
    'localTopbarStatus',
    'localSidebarNote',
    'localLoading',
    'localComposePlaceholder',
    'localComposeAction',
    'localComposeOpenHint',
    'localChatPlaceholderGroup',
    'localChatPlaceholderMember',
    'localDemoMentionHint',
    'localShortcutsHint',
    'localNotFoundTitle',
    'localNotFoundDescription',
    'localNotFoundAction',
  ]
  for (const key of keys) {
    assert.equal(typeof zh[key], 'string', `zh ${key}`)
    assert.ok(zh[key]!.length > 0, `zh ${key}`)
    assert.equal(typeof en[key], 'string', `en ${key}`)
    assert.ok(en[key]!.length > 0, `en ${key}`)
  }
  assert.ok(zh.localChatPlaceholderMember.includes('{{role}}'))
  assert.ok(en.localChatPlaceholderMember.includes('{{role}}'))
})

test('legacy entries remain wired to the old App and its providers', () => {
  const main = read('src/main.tsx')
  const app = read('src/App.tsx')
  assert.ok(main.includes("import App from './App.tsx'"))
  assert.ok(app.includes('<AuthProvider>'))
  assert.ok(app.includes('<WorkbenchTaskProvider>'))
  assert.ok(app.includes('<WorkbenchLayout onExit={handleLogout} />'))
  assert.ok(app.includes("const localPreview = import.meta.env.MODE === 'team-demo'"))
})
