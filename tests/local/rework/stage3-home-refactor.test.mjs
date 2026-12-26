/**
 * Stage3Home maintainability refactor guard (D3).
 *
 * Stage3Home keeps its export path, props, state ownership and render output.
 * Pure config/presentation models live in stage3/home/*, controlled view blocks
 * and panels keep every data-stage3-* hook and visible copy, and effect
 * subscriptions/cleanup are verified through rendered behavior.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test, { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { buildStudioBatchTemplate } from '../../../shared/studio-batch-templates.ts'
import { TEAM_ARCHITECTURES } from '../../../shared/team-architectures.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const STAGE3_DIR = 'plugins/workbench-brand/src/client/stage3'
const HOME_DIR = `${STAGE3_DIR}/home`
const STAGE3_HOME = read(`${STAGE3_DIR}/Stage3Home.tsx`)

const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const stubPrimitives = {
  name: 'stub-dsh-primitives',
  setup(builder) {
    builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'stub' }))
    builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
      loader: 'js',
      contents: [
        'const Icon = () => null',
        'export const IconCheckOutlineRegular = Icon',
        'export const IconChevronDownOutlineRegular = Icon',
        'export const IconChevronLeftOutlineRegular = Icon',
        'export const IconChevronRightOutlineRegular = Icon',
        'export const IconCloseOutlineRegular = Icon',
        'export const IconInfoOutlineRegular = Icon',
        'export const IconSearchOutlineRegular = Icon',
        'export const IconWarningOutlineRegular = Icon',
        'export const Modal = ({ children }) => children ?? null',
        'export const Tooltip = ({ children }) => children ?? null',
      ].join('\n'),
    }))
  },
}

const BUNDLE_ENTRY = [
  `export { Stage3Home } from './${STAGE3_DIR}/Stage3Home.tsx'`,
  `export * as config from './${HOME_DIR}/config.ts'`,
  `export * as navigation from './${HOME_DIR}/navigation.ts'`,
  `export * as model from './${HOME_DIR}/model.ts'`,
  `export * as styles from './${HOME_DIR}/styles.ts'`,
  `export { ArchitecturePanel } from './${HOME_DIR}/ArchitecturePanel.tsx'`,
  `export { ViewMenu } from './${HOME_DIR}/ViewMenu.tsx'`,
  `export { ComposerRecipient } from './${HOME_DIR}/ComposerRecipient.tsx'`,
  `export { DemoBar } from './${HOME_DIR}/DemoBar.tsx'`,
  `export { HomeToasts } from './${HOME_DIR}/HomeToasts.tsx'`,
  `export { ScenarioEditorDialog } from './${HOME_DIR}/ScenarioEditorDialog.tsx'`,
  `export { DispatchDialog } from './${HOME_DIR}/DispatchDialog.tsx'`,
  `export { HomeFooter } from './${HOME_DIR}/HomeFooter.tsx'`,
  `export { TopBar } from './${HOME_DIR}/TopBar.tsx'`,
  `export { BUILTIN_DEMO_SCENARIOS, DEMO_SCENARIO_CAMPAIGN } from './${STAGE3_DIR}/orchestration/demoScenarios.ts'`,
  `export { createDemoState, projectDemoSnapshot, stepDemoForward, validateScenarioJson } from './${STAGE3_DIR}/orchestration/demoEngine.ts'`,
].join('\n')

const built = await build({
  stdin: { contents: BUNDLE_ENTRY, resolveDir: repoRoot, loader: 'ts', sourcefile: 'stage3-home-refactor-modules.ts' },
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  jsx: 'automatic',
  loader: { '.css': 'text', '.webp': 'dataurl' },
  external: ['react', 'react-dom', 'react-dom/server', 'react/jsx-runtime'],
  plugins: [stubPrimitives],
  logLevel: 'silent',
})
const bundleModule = { exports: {} }
new Function('module', 'exports', 'require', built.outputFiles[0].text)(bundleModule, bundleModule.exports, require)
const mod = bundleModule.exports
const {
  Stage3Home, ArchitecturePanel, ViewMenu, ComposerRecipient, DemoBar, HomeToasts,
  ScenarioEditorDialog, DispatchDialog, HomeFooter, TopBar,
} = mod
const { config, navigation, model, styles } = mod

const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
after(() => {
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage)
  else delete globalThis.localStorage
})

function makeStorage(entries = {}) {
  const data = { ...entries }
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null },
    setItem(key, value) { data[key] = String(value) },
    removeItem(key) { delete data[key] },
    data,
  }
}

function useStorage(storage) {
  globalThis.localStorage = storage
  return storage
}

const throwingStorage = {
  getItem() { throw new Error('storage denied') },
  setItem() { throw new Error('storage denied') },
  removeItem() { throw new Error('storage denied') },
}

function renderComponent(component, props = {}, options = {}) {
  const errors = []
  const original = console.error
  console.error = (...args) => { errors.push(args.map((arg) => String(arg)).join(' ')) }
  let html = ''
  try {
    html = renderToStaticMarkup(React.createElement(component, props))
  } finally {
    console.error = original
  }
  const unexpected = errors.filter((entry) => !(
    options.allowKnown
    && (entry.includes('useLayoutEffect does nothing on the server') || (entry.includes('key') && entry.includes('spread')))
  ))
  return { html, errors, unexpected }
}

function renderClean(component, props = {}) {
  const result = renderComponent(component, props)
  assert.deepEqual(result.unexpected, [], `unexpected console.error for ${component.name}`)
  return result.html
}

const localTime = (timestamp) => {
  const date = new Date(timestamp)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/* -------------------------------------------------------------------------- */
/* Pure config + model                                                         */
/* -------------------------------------------------------------------------- */

test('home config keeps mode ids, labels, defaults, storage keys and icon mappings', () => {
  assert.deepEqual(config.STAGE3_MODE_OPTIONS, [
    ['panorama', '全景协作'],
    ['plane', '平面指挥'],
    ['island', '3D 空间'],
    ['group', '工作群'],
    ['team', '我的团队'],
  ])
  assert.deepEqual(config.DISPLAY_MODE_OPTIONS, [
    ['panorama', '全景协作', '指挥中枢、部门联动与记忆知识全景'],
    ['plane', '平面指挥', '节点画布与分工连线'],
    ['island', '3D 空间', '立体工位与协作动效'],
    ['group', '工作群', '消息流与任务进度'],
  ])
  assert.equal(config.DEFAULT_STAGE3_MODE, 'panorama')
  assert.equal(config.DEFAULT_ARCHITECTURE, 'parallel')
  assert.deepEqual(config.TEAM_ARCHITECTURE_IDS, ['quick', 'parallel', 'delivery'])
  for (const mode of ['panorama', 'plane', 'island', 'group', 'team']) {
    assert.equal(config.isStage3Mode(mode), true)
  }
  for (const invalid of [null, '', 'unknown', 'TEAM']) {
    assert.equal(config.isStage3Mode(invalid), false)
    assert.equal(config.isDisplayMode(invalid), false)
    assert.equal(config.isTeamArchitecture(invalid), false)
  }
  assert.equal(config.isDisplayMode('team'), false)
  assert.equal(config.isDisplayMode('panorama'), true)
  assert.equal(config.isTeamArchitecture('multimedia'), false)
  assert.equal(config.stage3ModeLabel('team'), '我的团队')
  assert.equal(config.stage3ModeLabel('group'), '工作群')
  assert.equal(config.defaultDisplayModeFor('team'), 'panorama')
  assert.equal(config.defaultDisplayModeFor('panorama'), 'panorama')
  assert.equal(config.defaultDisplayModeFor('island'), 'island')

  const keys = config.homeStorageKeys('no996:team:root:space-a')
  assert.equal(keys.root, 'no996:team:root:space-a')
  assert.equal(keys.defaultMode, 'no996:team:root:space-a:defaultMode')
  assert.equal(keys.defaultPlan, 'no996:team:root:space-a:default')
  assert.equal(keys.planForRoot('lead-id'), 'no996:team:root:space-a:plan:lead-id')
  assert.equal(keys.demoScenario, 'no996:team:root:space-a:demoScenario')
  assert.equal(keys.panorama, 'no996:team:root:space-a:pano')

  for (const id of config.TEAM_ARCHITECTURE_IDS) assert.ok(navigation.ARCH_ICONS[id], `missing architecture icon ${id}`)
  for (const id of config.DISPLAY_MODE_IDS) assert.ok(navigation.DISPLAY_MODE_ICONS[id], `missing display icon ${id}`)
  assert.ok(styles.DISPATCH_OVERLAY_STYLE && styles.DISPATCH_CARD_STYLE && styles.DISPATCH_INPUT_STYLE)
})

test('home model persistence readers stay SSR-safe and reject invalid persisted values', () => {
  useStorage(makeStorage({
    'k:mode': 'group',
    'k:plan': 'delivery',
    'pin:plan:root-1': 'delivery',
    'pin:plan:old': 'multimedia',
  }))
  try {
    assert.equal(model.readDefaultMode('k:mode'), 'group')
    assert.equal(model.readDefaultMode('k:missing'), 'panorama')
    assert.equal(model.readDefaultMode('k:plan'), 'panorama')
    assert.equal(model.readPlan('k:plan'), 'delivery')
    assert.equal(model.readPlan('k:missing'), undefined)
    assert.equal(model.readPlan('k:mode'), undefined)
    assert.equal(model.readPlanForRoot('pin', 'root-1', 'quick'), 'delivery')
    assert.equal(model.readPlanForRoot('pin', 'old', 'quick'), 'quick')
    assert.equal(model.readPlanForRoot('pin', 'root-2', 'quick'), 'quick')

    const scenario = mod.DEMO_SCENARIO_CAMPAIGN
    assert.equal(model.readSavedDemoScenario('pin'), null)
    globalThis.localStorage.setItem('pin:demoScenario', JSON.stringify(scenario))
    assert.equal(model.readSavedDemoScenario('pin')?.id, scenario.id)
    globalThis.localStorage.setItem('pin:demoScenario', '{not-json')
    assert.equal(model.readSavedDemoScenario('pin'), null)

    globalThis.localStorage = throwingStorage
    assert.equal(model.readDefaultMode('k:mode'), 'panorama')
    assert.equal(model.readPlan('k:plan'), undefined)
    assert.equal(model.readPlanForRoot('pin', 'root-1', 'parallel'), 'parallel')
    assert.equal(model.readSavedDemoScenario('pin'), null)
  } finally {
    useStorage(makeStorage())
  }
})

test('home model demo scenario resolution keeps builtin order and custom fallback', () => {
  const builtin = mod.BUILTIN_DEMO_SCENARIOS[0]
  const custom = { ...mod.DEMO_SCENARIO_CAMPAIGN, id: 'custom-scenario', title: '自定义标题' }
  assert.equal(model.resolveActiveScenario(custom, 'custom'), custom)
  assert.equal(model.resolveActiveScenario(custom, builtin.id), builtin)
  assert.equal(model.resolveActiveScenario(null, 'custom'), builtin)
  assert.equal(model.resolveActiveScenario(custom, 'unknown-id'), builtin)

  const options = model.resolveDemoScenarioOptions(custom)
  assert.equal(options.length, mod.BUILTIN_DEMO_SCENARIOS.length + 1)
  assert.deepEqual(options[0], { id: builtin.id, label: builtin.title.replace(/^AI 团队协作全景 · /, '') })
  assert.deepEqual(options.at(-1), { id: 'custom', label: '自定义剧本' })
  assert.equal(model.resolveDemoScenarioOptions(null).at(-1).id, mod.BUILTIN_DEMO_SCENARIOS.at(-1).id)

  assert.equal(model.resolveDemoScenarioLabel('custom', custom, builtin), '自定义剧本')
  assert.equal(model.resolveDemoScenarioLabel('custom', null, custom), '自定义标题')
  assert.equal(model.resolveDemoScenarioLabel(builtin.id, custom, builtin), builtin.title.replace(/^AI 团队协作全景 · /, ''))
})

test('home model helpers keep exact describe, dispatch-line, session-meta and status semantics', () => {
  assert.equal(model.describe(new TypeError('Failed to fetch')), '工作台连接中断，请在恢复后核对任务。')
  assert.equal(model.describe(new TypeError('network down')), '工作台连接中断，请在恢复后核对任务。')
  assert.equal(model.describe(new TypeError('other type')), 'other type')
  assert.equal(model.describe(new Error('boom')), 'boom')
  assert.equal(model.describe('plain'), 'plain')
  assert.equal(model.describe(null), 'null')
  assert.deepEqual(model.splitDispatchLines(' 第一行 \r\n\n 第二行 \r  \n'), ['第一行', '第二行'])
  assert.deepEqual(model.splitDispatchLines('   \n\t'), [])

  assert.equal(model.formatSessionMeta({ id: 'short' }), '#short')
  assert.equal(model.formatSessionMeta({ id: '1234567890' }), '#567890')
  assert.equal(model.formatSessionMeta({ id: '1234567890', updatedAt: Number.NaN }), '#567890')
  assert.equal(model.formatSessionMeta({ id: '1234567890', updatedAt: 0 }), '#567890')
  const timestamp = new Date(2026, 0, 2, 3, 4, 5).getTime()
  assert.equal(model.formatSessionMeta({ id: '1234567890', updatedAt: timestamp }), `#567890 · ${localTime(timestamp)}`)
  assert.equal(model.formatSessionMeta({ id: 'root-abc', updatedAt: timestamp }), `#ot-abc · ${localTime(timestamp)}`)

  const projection = { agentPreset: 'no996-team-lead', enabled: true, tasks: [], members: [] }
  assert.equal(model.resolveHomeState({ error: 'x', root: '', projection: null, enabled: false }), 'error')
  assert.equal(model.resolveHomeState({ error: '', root: '', projection: null, enabled: false }), 'unbound')
  assert.equal(model.resolveHomeState({ error: '', root: 'root', projection: null, enabled: false }), 'loading')
  assert.equal(model.resolveHomeState({ error: '', root: 'root', projection, enabled: true }), 'ready')
  assert.equal(model.resolveHomeState({ error: '', root: 'root', projection, enabled: false }), 'disabled')
  assert.equal(model.resolveArchitectureCount(3), 4)
  assert.equal(model.resolveDispatchNewRoundRequired(true, false, 'root'), true)
  assert.equal(model.resolveDispatchNewRoundRequired(true, true, 'root'), false)
  assert.equal(model.resolveDispatchNewRoundRequired(true, false, ''), false)
  assert.equal(model.resolveDispatchNewRoundRequired(false, false, 'root'), false)
})

test('home model template, role, member, running ids and island task selection preserve gates', () => {
  const preview = { id: 'preview' }
  const liveTemplate = { id: 'live' }
  const leadProjection = { agentPreset: 'no996-team-lead', enabled: true, tasks: [], members: [] }
  const otherProjection = { agentPreset: 'no996-text', enabled: true, tasks: [], members: [] }
  const pickTemplate = (overrides = {}) => model.resolveActiveTemplate({
    mode: 'plane', fresh: false, occupied: false, root: '', projection: null, preview, liveTemplate, ...overrides,
  })
  assert.equal(pickTemplate(), preview)
  assert.equal(pickTemplate({ fresh: true, occupied: true, root: 'root' }), preview)
  assert.equal(pickTemplate({ root: 'root', projection: leadProjection }), preview)
  assert.equal(pickTemplate({ root: 'root', projection: otherProjection }), liveTemplate)
  assert.equal(pickTemplate({ occupied: true }), liveTemplate)
  assert.equal(pickTemplate({ mode: 'group' }), liveTemplate)
  assert.equal(pickTemplate({ mode: 'plane', occupied: true, fresh: true }), preview)

  const roles = [{ id: 'lead' }, { id: 'text' }]
  assert.deepEqual(model.resolveSelectedRole(roles, 'text'), roles[1])
  assert.deepEqual(model.resolveSelectedRole(roles, 'missing'), roles[0])
  assert.equal(model.resolveSelectedRole([], 'lead'), undefined)

  const member = { id: 'member-text', label: '文案专员' }
  const boundMembers = { text: member }
  assert.equal(model.resolveBoundMember({ role: roles[1], template: preview, preview, boundMembers }), undefined)
  assert.equal(model.resolveBoundMember({ role: roles[1], template: liveTemplate, preview, boundMembers }), member)
  assert.equal(model.resolveBoundMember({ role: undefined, template: liveTemplate, preview, boundMembers }), undefined)

  assert.deepEqual(model.resolveRunningSessionIds(null, ['root', 'm1'], 'root'), [])
  assert.deepEqual(model.resolveRunningSessionIds({ enabled: false, members: [{ id: 'm1' }] }, ['root', 'm1', 'm2'], 'root'), [])
  assert.deepEqual(model.resolveRunningSessionIds({ enabled: true, members: [{ id: 'm1' }, { id: 'm3' }] }, ['root', 'm1', 'm2', 'm3'], 'root'), ['root', 'm1', 'm3'])
  assert.deepEqual(model.resolveIslandTasks(null), [])
  assert.deepEqual(
    model.resolveIslandTasks({ tasks: [{ id: 't1', status: 'in_progress' }, { id: 't2', status: 'pending' }, { id: 't3', status: 'in_progress' }] }).map((task) => task.id),
    ['t1', 't3'],
  )
})

test('home model recipient and run label copy stay exact for every state', () => {
  const continuable = { isContinuable: true, sessionTarget: { parentSessionId: 'p', childSessionId: 'c', mode: 'continuable' }, displayLabel: '文案专员' }
  const nonContinuable = { isContinuable: false, sessionTarget: null, displayLabel: '视觉专员' }
  assert.deepEqual(model.resolveComposerRecipient({ composerResolved: continuable, root: 'root' }), {
    memberTarget: true,
    kind: 'member',
    label: '将发给：文案专员',
    title: '将发给：文案专员（可续聊成员的专属会话）',
    dotColor: '#0d9488',
    labelColor: 'var(--s3-ink)',
  })
  assert.deepEqual(model.resolveComposerRecipient({ composerResolved: nonContinuable, root: 'root' }), {
    memberTarget: false,
    kind: 'lead',
    label: '将发给：团队主管',
    title: '将发给：团队主管（官方输入框的普通对话，不会按 @ 文本派单）',
    dotColor: '#16a34a',
    labelColor: 'var(--s3-ink)',
  })
  assert.deepEqual(model.resolveComposerRecipient({ composerResolved: null, root: '' }), {
    memberTarget: false,
    kind: 'none',
    label: '未连接主管',
    title: '尚未连接团队主管',
    dotColor: '#94a3b8',
    labelColor: 'var(--s3-ink-2)',
  })
  assert.equal(model.resolveComposerRecipient({ composerResolved: { ...continuable, sessionTarget: null }, root: 'root' }).kind, 'lead')

  const task = { id: 't1', subject: '写标题', status: 'in_progress', ownerName: '文案专员' }
  const runLabel = (overrides = {}) => model.resolveActiveRunLabel({
    runState: { phase: 'idle', sessionId: '' }, tasks: [], members: [], running: [], composerResolved: null, ...overrides,
  })
  assert.equal(runLabel({ runState: { phase: 'idle', sessionId: '' } }), '')
  assert.equal(runLabel({ runState: { phase: 'error', sessionId: '' } }), '执行异常：展开查看详情')
  assert.equal(runLabel({ runState: { phase: 'error', sessionId: '', errorText: '超时' } }), '执行异常：超时')
  assert.equal(runLabel({ runState: { phase: 'done', sessionId: '' } }), '本轮执行完成，点击展开记录')
  assert.equal(runLabel({ runState: { phase: 'done', sessionId: '' }, tasks: [task] }), '已完成 · 写标题')
  assert.equal(runLabel({ runState: { phase: 'running', sessionId: '' } }), '正在执行 · 当前对话处理中…')
  assert.equal(runLabel({ runState: { phase: 'running', sessionId: '' }, tasks: [task] }), '正在执行 · 文案专员 · 写标题')
  assert.equal(runLabel({ runState: { phase: 'running', sessionId: '' }, tasks: [{ ...task, ownerName: undefined }] }), '正在执行 · 写标题')
  assert.equal(runLabel({ runState: { phase: 'running', sessionId: '' }, members: [{ id: 'm1', label: '视觉专员' }], running: ['m1'] }), '正在执行 · 视觉专员')
  assert.equal(runLabel({ runState: { phase: 'running', sessionId: '' }, members: [{ id: 'm1', name: '视觉成员' }], running: ['m1'] }), '正在执行 · 视觉成员')
  assert.equal(runLabel({ runState: { phase: 'running', sessionId: '' }, members: [{ id: 'm1' }], running: ['m1'] }), '正在执行 · 协作处理中…')
  assert.equal(runLabel({ runState: { phase: 'running', sessionId: '' }, composerResolved: continuable }), '正在执行 · 文案专员')
})

test('home model role detail, session picker labels and demo board data stay compatible', () => {
  const role = { id: 'lead', name: '团队主管' }
  const agentNode = {
    roleId: 'text', name: '文案专员', roleTitle: '内容创作', currentAction: '写标题',
    presetId: 'no996-text', workstation: 2, handoffTo: ['image'],
  }
  assert.equal(model.buildRoleDetail({ demoEnabled: false, selectedAgentNode: agentNode, role }), role)
  assert.equal(model.buildRoleDetail({ demoEnabled: true, selectedAgentNode: undefined, role }), role)
  const demoDetail = model.buildRoleDetail({ demoEnabled: true, selectedAgentNode: agentNode, role })
  assert.deepEqual(demoDetail, {
    id: 'text', name: '文案专员', duty: '写标题', brief: '内容创作 · 写标题',
    presetId: 'no996-text', workstation: 2, handoffTo: ['image'],
  })
  assert.notEqual(demoDetail.handoffTo, agentNode.handoffTo)

  const ts = new Date(2026, 0, 2, 3, 4, 5).getTime()
  const roots = [{ id: 'root-1', displayTitle: '春季新品', updatedAt: ts }, { id: 'root-2', title: '备用会话' }, { id: 'root-3' }]
  assert.equal(model.resolveSessionPickerLabel('', roots), '新工作群（不删除原会话）')
  assert.equal(model.resolveSessionPickerLabel('root-1', roots), `春季新品 · #root-1 · ${localTime(ts)}`)
  assert.equal(model.resolveSessionPickerLabel('root-2', roots), '备用会话 · #root-2')
  assert.equal(model.resolveSessionPickerLabel('root-9', roots), '当前工作群 · #root-9')

  const scenario = mod.DEMO_SCENARIO_CAMPAIGN
  const snapshot = mod.projectDemoSnapshot(mod.createDemoState(scenario))
  const board = model.buildDemoBoardData(snapshot)
  assert.equal(board.template.id, `demo-${snapshot.scenarioId}`)
  assert.equal(board.template.name, undefined, 'legacy demo title field is preserved as-is')
  assert.equal(board.template.tagline, undefined, 'legacy demo subtitle field is preserved as-is')
  assert.deepEqual(board.roles.map((item) => item.id), ['lead', ...snapshot.agents.map((agent) => agent.roleId)])
  assert.equal(board.roles[0].name, snapshot.ownerTitle)
  assert.equal(board.roles[0].duty, snapshot.ownerSubtitle)
  assert.deepEqual(board.roles[0].handoffTo, snapshot.agents.map((agent) => agent.roleId))
  assert.equal(board.members[0].id, 'demo-lead')
  assert.equal(board.members[0].name, '总参谋')
  assert.equal(board.members[0].label, '调度员')
  assert.equal(board.boundMembers.lead, board.members[0])
  for (const agent of snapshot.agents) {
    const member = board.boundMembers[agent.roleId]
    assert.equal(member.id, `demo-${agent.roleId}`)
    assert.equal(member.name, agent.name)
    assert.equal(member.label, agent.roleTitle)
    assert.equal(member.mode, 'continuable')
    assert.equal(member.agentPreset, agent.presetId)
  }
  assert.equal(board.runningSessionIds.length, snapshot.agents.filter((agent) => agent.status === 'running' || agent.status === 'handoff').length)
  assert.equal(board.tasks.length, snapshot.agents.filter((agent) => agent.status !== 'idle').length)
  const handoffEdges = snapshot.edges.filter((edge) => edge.direction === 'handoff')
  assert.deepEqual(board.template.layout.handoffEdges, handoffEdges.map((edge) => ({ from: edge.fromId, to: edge.toId, label: edge.label })))
  assert.deepEqual(board.template.layout.dependsOn, snapshot.agents.map((agent) => ({ from: 'lead', to: agent.roleId })))
})

/* -------------------------------------------------------------------------- */
/* Controlled panels / view blocks SSR                                         */
/* -------------------------------------------------------------------------- */

const noop = () => {}

test('ArchitecturePanel SSR keeps architecture rows, default badge, session picker and refresh gate', () => {
  const ts = new Date(2026, 0, 2, 3, 4, 5).getTime()
  const roots = [{ id: 'root-1', displayTitle: '春季新品', updatedAt: ts }, { id: 'root-2', title: '备用会话' }, { id: 'root-3' }]
  const base = {
    plan: 'parallel', defaultPlan: 'quick', occupied: false, starting: false,
    roots, root: 'root-1', sessionMenuOpen: false, sessionMenuRef: { current: null },
    onChoosePlan: noop, onSetDefaultPlan: noop, onToggleSessionMenu: noop,
    onSelectSession: noop, onCloseSessionMenu: noop, onOpenPlugins: noop, onRefresh: noop,
    refreshDisabled: false,
  }
  const html = renderClean(ArchitecturePanel, base)
  assert.ok(html.includes('role="dialog" aria-label="工作群设置"'))
  assert.ok(html.includes('<strong>团队架构</strong><span>切换不中断任务</span>'))
  assert.deepEqual([...html.matchAll(/data-team-plan="([^"]+)"/g)].map((match) => match[1]), ['quick', 'parallel', 'delivery'])
  assert.ok(html.includes('快速创作') && html.includes('2 角色'))
  assert.ok(html.includes('图文协作') && html.includes('3 角色'))
  assert.ok(html.includes('完整交付') && html.includes('5 角色'))
  assert.doesNotMatch(html, /全案影音交付|6 角色|图片创作/)
  for (const plan of ['quick', 'parallel', 'delivery']) assert.ok(html.includes(TEAM_ARCHITECTURES[plan].description))
  assert.ok(html.includes('全景') === false)
  assert.ok(html.includes('设「图文协作」为默认'))
  assert.ok(html.includes('data-stage3-session-select=""'))
  assert.ok(html.includes(`春季新品 · #root-1 · ${localTime(ts)}`))
  assert.ok(html.includes('默认</span>'))
  const parallelButton = html.slice(html.indexOf('data-team-plan="parallel"') - 120, html.indexOf('data-team-plan="delivery"'))
  assert.ok(parallelButton.includes('aria-pressed="true"'))
  assert.ok(parallelButton.includes('is-selected'))
  assert.ok(parallelButton.includes('<strong>图文协作</strong>'))

  const custom = renderClean(ArchitecturePanel, {
    ...base, plan: 'quick', occupied: true, starting: true, refreshDisabled: true,
    roots: [], root: 'root-missing-012345', sessionMenuOpen: true,
  })
  assert.ok(custom.includes('为新一轮选择架构'))
  assert.ok(custom.includes('当前已是默认架构'))
  assert.ok(custom.includes('当前工作群 · #012345'))
  assert.ok(custom.includes('新工作群（不删除原会话）'))
  assert.ok(custom.includes('aria-selected="true"'))
  assert.match(custom, /data-team-plan="quick"[^>]*disabled=""/)
  assert.ok(custom.includes('class="wb-pressable no996-s3__btn" disabled="">刷新团队</button>'))
  assert.ok(custom.includes('角色="listbox"') === false)
  assert.ok(custom.includes('role="listbox" aria-label="选择主会话"'))

  const list = renderClean(ArchitecturePanel, { ...base, sessionMenuOpen: true })
  assert.ok(list.includes('class="wb-pressable no996-s3__archItem is-selected" role="option" aria-selected="true"'))
  assert.ok(list.includes('春季新品'))
  assert.ok(list.includes('备用会话'))
  assert.ok(list.includes('会话 3'))
  assert.ok(list.includes(`#root-1 · ${localTime(ts)}`))

  const emptyRoot = renderClean(ArchitecturePanel, { ...base, root: '', sessionMenuOpen: true })
  assert.ok(emptyRoot.includes('class="wb-pressable no996-s3__archItem is-selected" role="option" aria-selected="true"'))
  assert.ok(emptyRoot.includes('新工作群（不删除原会话）'))
})

test('ViewMenu SSR keeps trigger identity, display options, active/default states and star labels', () => {
  const base = {
    mode: 'plane', lastDisplayMode: 'plane', defaultMode: 'panorama', open: true, menuRef: { current: null },
    onToggle: noop, onSelectMode: noop, onSetDefaultMode: noop,
  }
  const html = renderClean(ViewMenu, base)
  assert.ok(html.includes('id="no996-s3-tab-plane"'))
  assert.ok(html.includes('data-stage3-mode-tab="plane"'))
  assert.ok(html.includes('aria-haspopup="menu" aria-expanded="true"'))
  assert.ok(html.includes('<span>平面指挥</span>'))
  assert.ok(html.includes('class="wb-pressable no996-s3__mode is-active"'))
  assert.ok(html.includes('role="menu" aria-label="切换展示形式"'))
  assert.equal((html.match(/role="menuitemradio"/g) ?? []).length, 4)
  assert.equal((html.match(/aria-checked="true"/g) ?? []).length, 1)
  assert.ok(html.includes('class="wb-pressable no996-s3__viewRowMain" role="menuitemradio" aria-checked="true"'))
  assert.ok(html.includes('指挥中枢、部门联动与记忆知识全景'))
  assert.ok(html.includes('节点画布与分工连线'))
  assert.ok(html.includes('立体工位与协作动效'))
  assert.ok(html.includes('消息流与任务进度'))
  assert.ok(html.includes('aria-label="全景协作已是默认视图"'))
  assert.ok(html.includes('title="当前默认视图"'))
  assert.ok(html.includes('aria-label="将平面指挥设为默认视图"'))
  assert.ok(html.includes('aria-label="将3D 空间设为默认视图"'))
  assert.ok(html.includes('aria-label="将工作群设为默认视图"'))

  const closedTeam = renderClean(ViewMenu, {
    ...base, mode: 'team', lastDisplayMode: 'group', defaultMode: 'plane', open: false,
  })
  assert.ok(closedTeam.includes('id="no996-s3-tab-group"'))
  assert.ok(closedTeam.includes('data-stage3-mode-tab="group"'))
  assert.ok(closedTeam.includes('aria-expanded="false"'))
  assert.ok(closedTeam.includes('<span>工作群</span>'))
  assert.ok(closedTeam.includes('role="menu"') === false)
  const triggerTag = closedTeam.slice(closedTeam.indexOf('<button'), closedTeam.indexOf('</button>') + 9)
  assert.equal(triggerTag.includes('is-active'), false)
})

test('ComposerRecipient SSR reflects only truthful member/lead/none targets', () => {
  const member = renderClean(ComposerRecipient, {
    recipient: model.resolveComposerRecipient({
      composerResolved: { isContinuable: true, sessionTarget: { parentSessionId: 'p', childSessionId: 'c' }, displayLabel: '文案专员' },
      root: 'root-1',
    }),
  })
  assert.ok(member.includes('data-stage3-composer-recipient="member"'))
  assert.ok(member.includes('将发给：文案专员'))
  assert.ok(member.includes('title="将发给：文案专员（可续聊成员的专属会话）"'))
  assert.ok(member.includes('background:#0d9488'))
  assert.ok(member.includes('color:var(--s3-ink)'))

  const lead = renderClean(ComposerRecipient, {
    recipient: model.resolveComposerRecipient({ composerResolved: null, root: 'root-1' }),
  })
  assert.ok(lead.includes('data-stage3-composer-recipient="lead"'))
  assert.ok(lead.includes('将发给：团队主管'))
  assert.ok(lead.includes('background:#16a34a'))

  const none = renderClean(ComposerRecipient, {
    recipient: model.resolveComposerRecipient({ composerResolved: null, root: '' }),
  })
  assert.ok(none.includes('data-stage3-composer-recipient="none"'))
  assert.ok(none.includes('未连接主管'))
  assert.ok(none.includes('background:#94a3b8'))
  assert.ok(none.includes('color:var(--s3-ink-2)'))
})

test('DemoBar SSR keeps playback controls, loop state, scenario menu and replace JSON copy', () => {
  const scenario = mod.BUILTIN_DEMO_SCENARIOS[0]
  const demoState = mod.createDemoState(scenario)
  const base = {
    demoState, demoPlaying: true, demoLoop: true, scenarioMenuOpen: false,
    demoScenarioId: scenario.id, customScenario: null, activeScenario: scenario,
    scenarioMenuRef: { current: null }, onStepBack: noop, onStepForward: noop, onReset: noop,
    onTogglePlaying: noop, onToggleLoop: noop, onToggleScenarioMenu: noop, onSelectScenario: noop, onOpenEditor: noop,
  }
  const html = renderClean(DemoBar, base)
  assert.ok(html.includes('data-stage3-demo-bar=""'))
  assert.ok(html.includes('role="toolbar" aria-label="演示模式控制台"'))
  assert.ok(html.includes(`演示 1/${scenario.stages.length}`))
  assert.ok(html.includes('aria-label="上一步"'))
  assert.ok(html.includes('aria-label="下一步"'))
  assert.ok(html.includes('data-stage3-demo-next=""'))
  assert.ok(html.includes('data-stage3-demo-play=""'))
  assert.ok(html.includes('aria-label="暂停"'))
  assert.ok(html.includes('<span>暂停</span>'))
  assert.ok(html.includes('aria-label="重置"'))
  assert.ok(html.includes('type="checkbox" class="wb-checkbox__input" checked=""'))
  assert.ok(html.includes('aria-label="切换演示剧本"'))
  assert.ok(html.includes('aria-expanded="false"'))
  assert.ok(html.includes(scenario.title.replace(/^AI 团队协作全景 · /, '')))
  assert.ok(html.includes('data-stage3-demo-edit=""'))
  assert.ok(html.includes('替换剧本 JSON'))
  assert.equal(html.includes('role="listbox"'), false)

  const paused = renderClean(DemoBar, { ...base, demoPlaying: false, demoLoop: false, scenarioMenuOpen: true })
  assert.ok(paused.includes('aria-label="播放"'))
  assert.ok(paused.includes('<span>播放</span>'))
  assert.equal(paused.includes('type="checkbox" class="wb-checkbox__input" checked=""'), false)
  assert.ok(paused.includes('aria-label="演示剧本列表"'))
  assert.ok(paused.includes('role="option" aria-selected="true"'))
  assert.equal((paused.match(/role="option"/g) ?? []).length, mod.BUILTIN_DEMO_SCENARIOS.length)

  const custom = { ...mod.DEMO_SCENARIO_CAMPAIGN, id: 'custom', title: '自定义演示剧本标题' }
  const withCustom = renderClean(DemoBar, {
    ...base, demoScenarioId: 'custom', customScenario: custom, activeScenario: custom, scenarioMenuOpen: true,
  })
  assert.ok(withCustom.includes('<span>自定义剧本</span>'))
  assert.equal((withCustom.match(/role="option"/g) ?? []).length, mod.BUILTIN_DEMO_SCENARIOS.length + 1)
  assert.ok(withCustom.includes('自定义演示剧本标题') === false)
})

test('HomeToasts SSR keeps alert ordering, real labels and all conditional visibility', () => {
  const projectionNotEnabled = { agentPreset: 'no996-team-lead', enabled: false, tasks: [], members: [] }
  const base = {
    dispatchError: '派工失败', error: '网络不可用', notice: '已保存草稿',
    transfer: { from: 'a', to: 'b', seq: 1, taskId: 't1', label: '张三 → 李四' },
    mode: 'plane', projection: projectionNotEnabled, enabled: false, starting: false, root: 'root-1',
    onCheckTasks: noop, onRefresh: noop, onOpenPlugins: noop, onOpenIsland: noop, onStartTeam: noop, onOpenMain: noop,
  }
  const html = renderClean(HomeToasts, base)
  assert.ok(html.includes('aria-live="polite"'))
  assert.ok(html.includes('派工失败'))
  assert.ok(html.includes('核对任务'))
  assert.ok(html.includes('网络不可用'))
  assert.ok(html.includes('重新读取'))
  assert.ok(html.includes('已保存草稿'))
  assert.ok(html.includes('任务交接：张三 → 李四'))
  assert.ok(html.includes('查看 3D 空间'))
  assert.ok(html.includes('当前会话未开启团队模式'))
  assert.ok(html.includes('开启团队'))
  assert.equal((html.match(/is-error/g) ?? []).length, 2)
  assert.equal((html.match(/role="alert"/g) ?? []).length, 2)

  const emptyRoot = renderClean(HomeToasts, { ...base, root: '', mode: 'island' })
  assert.ok(emptyRoot.includes('管理插件'))
  assert.ok(emptyRoot.includes('重新读取') === false)
  assert.equal(emptyRoot.includes('任务交接'), false)

  const otherPreset = renderClean(HomeToasts, {
    ...base, dispatchError: '', error: '', notice: '', transfer: undefined,
    projection: { ...projectionNotEnabled, agentPreset: 'no996-text' },
  })
  assert.ok(otherPreset.includes('前往原会话设置'))
  assert.equal(otherPreset.includes('>开启团队</button>'), false)
  assert.equal(otherPreset.includes('任务交接'), false)

  const enabled = renderClean(HomeToasts, { ...base, dispatchError: '', error: '', notice: '', transfer: undefined, enabled: true })
  assert.equal(enabled.includes('当前会话未开启团队模式'), false)
  const starting = renderClean(HomeToasts, { ...base, dispatchError: '', error: '', notice: '', transfer: undefined, starting: true })
  assert.equal(starting.includes('当前会话未开启团队模式'), false)
  assert.equal(renderClean(HomeToasts, {
    ...base, dispatchError: '', error: '', notice: '', transfer: undefined, projection: null,
  }).includes('当前会话未开启团队模式'), false)
})

test('ScenarioEditorDialog SSR keeps local-only JSON editor copy, error and apply hook', () => {
  const base = {
    draft: '{"title":"演示稿"}', error: '', onChangeDraft: noop, onCancel: noop, onReset: noop, onApply: noop,
  }
  const html = renderClean(ScenarioEditorDialog, base)
  assert.ok(html.includes('role="dialog" aria-modal="true" aria-label="替换演示剧本 JSON"'))
  assert.ok(html.includes('替换演示剧本数据（JSON）'))
  assert.ok(html.includes('所有部门名称（如商务部、老板部）、岗位节点、步骤、工具调用与最终汇报均可直接修改替换，仅保存在当前浏览器本地。'))
  assert.ok(html.includes('{&quot;title&quot;:&quot;演示稿&quot;}'))
  assert.equal(html.includes('role="alert"'), false)
  assert.ok(html.includes('恢复默认剧本'))
  assert.ok(html.includes('取消'))
  assert.ok(html.includes('data-stage3-demo-apply=""'))
  assert.ok(html.includes('应用并立即生效'))
  const withError = renderClean(ScenarioEditorDialog, { ...base, draft: 'bad', error: 'JSON 格式无效' })
  assert.ok(withError.includes('role="alert" style="color:#dc2626;font-size:12px">JSON 格式无效'))
})

test('DispatchDialog SSR keeps every data hook, preview state, reference gate and copy', () => {
  const base = {
    plan: 'quick', fresh: false, occupied: false, root: 'root-abcdef',
    starting: false, receipt: null, newRoundRequired: false,
    background: { project: '通勤杯', page: '产品定位', action: '写标题' },
    instruction: '写 3 条标题', deliverables: '', acceptance: '', error: '', attempted: false, blockers: [],
    references: [
      { label: '商品资料', detail: '容量 450ml', authorized: true },
      { label: '内部成本', authorized: false },
      { label: '隔离客单', authorized: true, isolated: true },
      { detail: '无标题', authorized: true },
    ],
    refKeys: ['0'],
    preview: { text: '预览正文', usedDefaultDeliverables: true, usedDefaultAcceptance: false, includedReferences: 1 },
    dispatchContext: { templateName: '电商上新', roleName: '文案专员' },
    dialogRef: { current: null }, textareaRef: { current: null },
    onClose: noop, onConfirm: noop, onInstructionChange: noop, onDeliverablesChange: noop,
    onAcceptanceChange: noop, onBackgroundChange: noop, onNewRoundChange: noop, onToggleReference: noop,
  }
  const html = renderClean(DispatchDialog, base)
  for (const marker of [
    'data-stage3-dispatch-overlay=""', 'data-stage3-dispatch-dialog=""', 'data-stage3-dispatch-recipient=""',
    'data-stage3-dispatch-instruction=""', 'data-stage3-dispatch-deliverables=""', 'data-stage3-dispatch-acceptance=""',
    'data-stage3-dispatch-project=""', 'data-stage3-dispatch-page=""', 'data-stage3-dispatch-action=""',
    'data-stage3-dispatch-references=""', 'data-stage3-dispatch-preview=""', 'data-stage3-dispatch-confirm=""',
  ]) assert.ok(html.includes(marker), `missing ${marker}`)
  assert.ok(html.includes('按当前架构派工'))
  assert.ok(html.includes('独立于官方对话输入框：先填写并核对指令，确认后只派发一次。'))
  assert.ok(html.includes('将发给：团队主管'))
  assert.ok(html.includes('当前架构：快速创作'))
  assert.ok(html.includes('类型：文本创作'))
  assert.doesNotMatch(html, /类型：图片创作|实际图片附件/)
  assert.ok(html.includes(TEAM_ARCHITECTURES.quick.description))
  assert.ok(html.includes('确认后由当前主管会话一次性派工；若该会话已有对话、成员或任务，后端会拒绝，不会重排旧群。'))
  assert.ok(html.includes(`分工：${TEAM_ARCHITECTURES.quick.steps[0].name}`))
  assert.ok(html.includes('写 3 条标题'))
  assert.ok(html.includes('placeholder="写明任务对象、目标、数量、风格与禁忌。例如：为通勤杯新品写 3 条小红书标题，每条不超过 20 字，不使用绝对化用语。"'))
  assert.ok(html.includes('>7/4000</span>'))
  assert.ok(html.includes('交付物、验收标准与背景（可选）'))
  assert.ok(html.includes('留空则使用当前架构的文字验收清单'))
  assert.ok(html.includes('（确认后作为文字批次的任务说明）'))
  assert.doesNotMatch(html, /审核\/图片要求|原样作为 instruction/)
  assert.ok(html.includes('value="通勤杯"'))
  assert.ok(html.includes('value="产品定位"'))
  assert.ok(html.includes('value="写标题"'))
  assert.ok(html.includes('商品资料'))
  assert.ok(html.includes('容量 450ml'))
  assert.ok(html.includes('内部成本'))
  assert.ok(html.includes('尚未授权，不能附带'))
  assert.ok(html.includes('隔离客单'))
  assert.ok(html.includes('需要隔离，不能随全体成员共用的团队指令发出'))
  assert.ok(html.includes('参考资料 4'))
  assert.ok(html.includes('已授权'))
  assert.ok(html.includes('来源参考（仅作背景，不改变收件人）：电商上新 · 文案专员'))
  assert.ok(html.includes('交付物使用默认清单 · 验收使用自定义清单 · 已授权资料 1 项'))
  assert.ok(html.includes('>预览正文</pre>'))
  assert.match(html, /受理回执.*系统不会自动重发/)
  assert.ok(html.includes('确认派工（发给团队主管）'))
  assert.ok(html.includes('data-stage3-dispatch-reference="0"') && html.includes('data-stage3-dispatch-reference="3"'))
  const inputTag = (index) => html.match(new RegExp(`<input[^>]*data-stage3-dispatch-reference="${index}"[^>]*>`))?.[0] ?? ''
  const ref0 = inputTag(0)
  assert.ok(ref0.includes('checked=""'))
  assert.equal(ref0.includes('disabled=""'), false)
  const ref1 = inputTag(1)
  assert.ok(ref1.includes('disabled=""'))
  assert.equal(ref1.includes('checked=""'), false)
  const ref2 = inputTag(2)
  assert.ok(ref2.includes('disabled=""'))
  assert.ok(html.includes('需要隔离'))
  assert.equal(html.includes('data-stage3-dispatch-last-receipt'), false)
  assert.equal(html.includes('data-stage3-dispatch-error'), false)
  assert.equal(html.includes('data-stage3-dispatch-issues'), false)
  assert.equal(html.includes('data-stage3-dispatch-new-round'), false)
  const tagWithData = (source, marker) => source.match(new RegExp(`<[a-z]+[^>]*${marker}[^>]*>`))?.[0] ?? ''
  const confirm0 = tagWithData(html, 'data-stage3-dispatch-confirm=""')
  assert.equal(confirm0.includes('disabled=""'), false)

  const delivery = renderClean(DispatchDialog, {
    ...base, plan: 'delivery', fresh: true, occupied: true, root: 'root-abcdef',
  })
  assert.ok(delivery.includes('类型：文本创作'))
  assert.ok(delivery.includes('产品图文字方案'))
  assert.ok(delivery.includes('当前架构：完整交付'))
  assert.equal(delivery.includes(TEAM_ARCHITECTURES.quick.description), false)
  assert.ok(delivery.includes(TEAM_ARCHITECTURES.delivery.description))
  assert.ok(delivery.includes('确认后将新建空白主管会话并派工，不改动现有工作群。'))
  const [planner, text, visual, review] = TEAM_ARCHITECTURES.delivery.steps.map(step => step.name)
  assert.ok(delivery.includes(`分工：${planner}；${text}（前置：${planner}）；${visual}（前置：${planner}）；${review}（前置：${text}、${visual}）`))

  const occupied = renderClean(DispatchDialog, { ...base, occupied: true })
  assert.ok(occupied.includes('当前工作群已有成员或任务，直接确认会被后端拒绝；请勾选下方「改为新建一轮」。'))
  const newRound = renderClean(DispatchDialog, { ...base, occupied: true, newRoundRequired: true, blockers: ['当前工作群已有成员或任务，直接派工会被拒绝；请先勾选「改为新建一轮」，旧群不会被重排。'], attempted: false })
  assert.ok(newRound.includes('data-stage3-dispatch-new-round=""'))
  assert.ok(newRound.includes('改为新建一轮空白主管会话（旧群保持不变）'))
  assert.ok(newRound.includes('data-stage3-dispatch-issues=""'))
  assert.ok(newRound.includes('当前工作群已有成员或任务，直接派工会被拒绝；请先勾选「改为新建一轮」，旧群不会被重排。'))
  assert.ok(tagWithData(newRound, 'data-stage3-dispatch-confirm=""').includes('disabled=""'))

  const blankInstruction = renderClean(DispatchDialog, { ...base, instruction: '', blockers: ['缺少工作指令。'] })
  assert.equal(blankInstruction.includes('data-stage3-dispatch-issues'), false)
  assert.ok(blankInstruction.includes('>0/4000</span>'))
  const attempted = renderClean(DispatchDialog, { ...base, instruction: '', attempted: true, blockers: ['缺少工作指令。'] })
  assert.ok(attempted.includes('data-stage3-dispatch-issues=""'))
  assert.ok(attempted.includes('<li>缺少工作指令。</li>'))

  const errored = renderClean(DispatchDialog, {
    ...base, error: '派工回执不完整，请先核对工作群。',
    receipt: { sessionId: 'root-abcdef', taskIds: ['task-1', 'task-2'], architecture: 'quick', architectureName: '快速创作' },
  })
  assert.ok(errored.includes('data-stage3-dispatch-error=""'))
  assert.ok(errored.includes('派工回执不完整，请先核对工作群。'))
  assert.ok(errored.includes('data-stage3-dispatch-last-receipt=""'))
  assert.ok(errored.includes('上次派工回执：已受理 2 项任务（快速创作，任务 task-1、task-2）。受理不代表任务已完成。'))

  const submitting = renderClean(DispatchDialog, { ...base, starting: true, preview: { ...base.preview, usedDefaultDeliverables: false, usedDefaultAcceptance: true, includedReferences: 0 } })
  assert.ok(submitting.includes('正在派工…'))
  assert.ok(submitting.includes('aria-busy="true"'))
  assert.ok(submitting.includes('交付物使用自定义清单 · 验收使用默认清单'))
  assert.equal(submitting.includes('已授权资料 0 项'), false)
  assert.ok(submitting.includes('disabled="">取消</button>'))
  assert.ok(submitting.includes('aria-label="关闭派工确认" title="关闭" disabled=""'))
  assert.ok(submitting.includes('data-stage3-dispatch-instruction=""'))
  assert.ok(submitting.includes('disabled=""'))

  const noRefs = renderClean(DispatchDialog, { ...base, references: [], refKeys: [], dispatchContext: null })
  assert.equal(noRefs.includes('data-stage3-dispatch-references'), false)
  assert.equal(noRefs.includes('来源参考（仅作背景'), false)
})

test('HomeFooter SSR keeps the single official composer slot, demo bar and hint copy', () => {
  const scenario = mod.BUILTIN_DEMO_SCENARIOS[0]
  const demoBar = {
    demoState: mod.createDemoState(scenario), demoPlaying: true, demoLoop: true, scenarioMenuOpen: false,
    demoScenarioId: scenario.id, customScenario: null, activeScenario: scenario, scenarioMenuRef: { current: null },
    onStepBack: noop, onStepForward: noop, onReset: noop, onTogglePlaying: noop, onToggleLoop: noop,
    onToggleScenarioMenu: noop, onSelectScenario: noop, onOpenEditor: noop,
  }
  const SessionProvider = ({ session, children }) => React.createElement('div', { 'data-test-provider': session?.id }, children)
  const renderSlot = (key, owner) => React.createElement('span', {
    'data-test-slot': key, 'data-preview': String(owner.previewOpen), 'data-transcript': String(owner.showTranscript),
  }, 'official-slot')
  const base = {
    demoEnabled: false, demoBar, composerResolved: null, mode: 'plane', starting: false, plan: 'parallel',
    retainedComposer: null, activeComposerKey: '', root: '', composerPreviewOpen: false,
    onClearActiveComposer: noop, onOpenMain: noop, onDemoPromptSubmitted: noop, onRunStateChange: noop,
  }
  const fallback = renderClean(HomeFooter, base)
  assert.ok(fallback.includes('<footer class="no996-s3__hud">'))
  assert.ok(fallback.includes('data-stage3-native-composer-fallback') === false)
  assert.ok(fallback.includes('选择已有工作群'))
  assert.equal(fallback.includes('data-stage3-demo-bar'), false)
  assert.equal(fallback.includes('data-stage3-native-composer'), false)
  assert.equal(fallback.includes('当前直连'), false)
  assert.equal(fallback.includes('正在按'), false)
  assert.equal(/<(input|textarea)\b/.test(fallback), false, 'footer must not add a second input')

  const rootFallback = renderClean(HomeFooter, { ...base, root: 'root-1' })
  assert.ok(rootFallback.includes('打开官方对话'))

  const composer = renderClean(HomeFooter, {
    ...base, root: 'root-1', demoEnabled: true, retainedComposer: { id: 'ref-1', ready: Promise.resolve(), release: noop },
    SessionProvider, renderSlot, activeComposerKey: 'parent:child', composerPreviewOpen: true,
    composerResolved: { isContinuable: true, displayLabel: '文案专员' },
    starting: true, plan: 'delivery',
  })
  assert.ok(composer.includes('data-stage3-demo-bar=""'))
  assert.ok(composer.includes('data-stage3-native-composer=""'))
  assert.ok(composer.includes('data-stage3-compact-preview="true"'))
  assert.ok(composer.includes('data-test-provider="ref-1"'))
  assert.ok(composer.includes('data-test-slot="no996.stage3.composer"'))
  assert.ok(composer.includes('data-preview="true"'))
  assert.ok(composer.includes('data-transcript="false"'))
  assert.ok(composer.includes('official-slot'))
  assert.ok(composer.includes('选择已有工作群') === false)
  assert.ok(composer.includes('当前直连：文案专员'))
  assert.ok(composer.includes('切回团队主管'))
  assert.ok(composer.includes('正在按「完整交付」准备并执行…'))
  assert.ok(composer.includes('展开过程'))
  assert.equal((composer.match(/data-stage3-native-composer/g) ?? []).length, 1)
  assert.equal(/<textarea\b/.test(composer), false, 'official composer wrapper must not include a second textarea')
  assert.equal((composer.match(/<input\b/g) ?? []).length, 1, 'only the pre-existing demo loop checkbox input may exist')
  assert.ok(composer.includes('type="checkbox"'))

  const teamMode = renderClean(HomeFooter, {
    ...base, mode: 'team', composerResolved: { isContinuable: true, displayLabel: '文案专员' },
  })
  assert.equal(teamMode.includes('当前直连'), false)

  const noSlotWithoutAll = renderClean(HomeFooter, {
    ...base, retainedComposer: { id: 'ref-1' }, SessionProvider, renderSlot: undefined, activeComposerKey: 'k',
  })
  assert.equal(noSlotWithoutAll.includes('official-slot'), false)
  assert.ok(noSlotWithoutAll.includes('选择已有工作群'))
})

test('TopBar SSR keeps only home, one view menu and one grouped more menu; architecture, dispatch and dev actions live inside more', () => {
  const base = {
    state: 'ready', mode: 'plane', lastDisplayMode: 'plane', defaultMode: 'plane',
    plan: 'parallel', defaultPlan: 'quick', fresh: false, occupied: false, starting: false, loading: false,
    root: 'root-1', roots: [{ id: 'root-1', title: '春季新品' }], panelOpen: false, panelRef: { current: null },
    panelTrigger: { current: null }, sessionMenuOpen: false, sessionMenuRef: { current: null },
    viewMenuOpen: false, viewMenuRef: { current: null }, moreOpen: false, moreRef: { current: null },
    demoEnabled: false, devLogs: false,
    onOpenHome: noop, onToggleDemo: noop, onToggleDevLogs: noop, onOpenTaskCenter: noop, onCloseMore: noop,
    onTogglePanel: noop, onChoosePlan: noop, onSetDefaultPlan: noop, onToggleSessionMenu: noop,
    onSelectSession: noop, onCloseSessionMenu: noop, onOpenPlugins: noop, onRefresh: noop, onOpenDispatch: noop,
    onToggleViewMenu: noop, onSelectView: noop, onSetDefaultView: noop, onOpenTeamTab: noop,
    onToggleMore: noop, onSetDefaultCurrentMode: noop, onOpenSessionPanel: noop, onRefreshFromMenu: noop, onOpenPluginsFromMenu: noop,
  }
  const closed = renderClean(TopBar, base)
  assert.ok(closed.includes('data-stage3-team-state="ready"'))
  assert.ok(closed.includes('data-stage3-home=""'))
  assert.ok(closed.includes('aria-label="回总控台主页"'))
  assert.ok(closed.includes('title="回总控台主页"'))
  assert.equal(closed.includes('data-stage3-mode-tab="team"'), false, 'team tab is grouped inside more')
  assert.ok(closed.includes('data-stage3-mode-tab="plane"'))
  assert.ok(closed.includes('aria-label="更多操作"'))
  assert.equal(closed.includes('data-stage3-composer-recipient'), false, 'recipient status moved next to the footer composer')
  assert.equal(closed.includes('data-stage3-dispatch-open'), false, 'dispatch is no longer a top-bar resident button')
  assert.equal(closed.includes('架构'), false, 'architecture name stays collapsed in the more menu')
  assert.equal(closed.includes('我的团队'), false)
  assert.equal(closed.includes('data-team-plan='), false)
  assert.equal(closed.includes('role="menu"'), false)
  assert.equal(closed.includes('data-stage3-demo-toggle'), false)
  assert.equal(closed.includes('data-stage3-dev-logs-toggle'), false)

  const opened = renderClean(TopBar, {
    ...base, panelOpen: true, viewMenuOpen: true, moreOpen: true, fresh: true, root: '', defaultMode: 'panorama',
  })
  assert.ok(opened.includes('data-stage3-more-action="architecture"'))
  assert.ok(opened.includes('团队架构：图文协作 · 新一轮'))
  assert.ok(opened.includes('aria-haspopup="dialog" aria-expanded="true"'))
  assert.ok(opened.includes('data-team-plan="quick"'))
  assert.ok(opened.includes('role="menu" aria-label="切换展示形式"'))
  assert.ok(opened.includes('role="menu" aria-label="本页操作"'))
  assert.ok(opened.includes('data-stage3-more-action="tasks"'))
  assert.ok(opened.includes('打开任务中心'))
  assert.ok(opened.includes('data-stage3-dispatch-open="more"'))
  assert.ok(opened.includes('按当前架构派工…'))
  assert.ok(opened.includes('title="按当前架构向团队主管派工：先预览并确认，确认后只派发一次（独立于官方输入框）"'))
  assert.ok(opened.includes('data-stage3-mode-tab="team"'))
  assert.ok(opened.includes('我的团队'))
  assert.ok(opened.includes('data-stage3-demo-toggle=""'))
  assert.ok(opened.includes('演示模式（开发）'))
  assert.ok(opened.includes('data-stage3-dev-logs-toggle=""'))
  assert.ok(opened.includes('显示运行日志（开发）'))
  assert.ok(opened.includes('data-stage3-more-action="default-view"'))
  assert.ok(opened.includes('设「平面指挥」为默认'))
  assert.ok(opened.includes('切换主会话'))
  assert.ok(opened.includes('刷新团队任务'))
  assert.ok(opened.includes('管理插件'))
  assert.ok(opened.includes('disabled="">刷新团队任务</button>'))
  for (const group of ['工作视图', '架构与任务', '会话与团队', '显示与开发']) {
    assert.ok(opened.includes(`role="presentation">${group}</div>`), `missing more group ${group}`)
  }
  assert.equal(opened.includes('data-stage3-composer-recipient'), false)

  const sameDefault = renderClean(TopBar, {
    ...base, mode: 'team', moreOpen: true, defaultMode: 'team',
  })
  assert.ok(sameDefault.includes('当前已是默认视图'))
  assert.ok(sameDefault.includes('disabled="">当前已是默认视图</button>'))
})

/* -------------------------------------------------------------------------- */
/* Stage3Home SSR + source boundaries                                          */
/* -------------------------------------------------------------------------- */

const BASE_HOME_PROPS = { openConversation: noop, openPlugins: noop }

function renderHome(props = {}, storageEntries = {}, options = { allowKnown: true }) {
  useStorage(makeStorage(storageEntries))
  const result = renderComponent(Stage3Home, { ...BASE_HOME_PROPS, ...props }, options)
  return result
}

test('Stage3Home SSR keeps root hooks, default panorama view and no second input on a bare scene', () => {
  const result = renderHome()
  assert.deepEqual(result.unexpected, [])
  const html = result.html
  assert.ok(html.includes('data-no996-brand-root=""'))
  assert.ok(html.includes('data-stage3-root=""'))
  assert.ok(html.includes('data-stage3-mode="panorama"'))
  assert.ok(html.includes('data-stage3-view="panorama"'))
  assert.ok(html.includes('data-stage3-bound-session=""'))
  assert.ok(html.includes('aria-label="不加班 · 总控台"'))
  assert.ok(html.includes('data-stage3-team-state="unbound"'))
  assert.ok(html.includes('data-stage3-panorama=""'))
  assert.ok(html.includes('data-stage3-home=""'))
  assert.equal(html.includes('data-stage3-dispatch-open="top"'), false)
  assert.equal(html.includes('data-stage3-dispatch-open="more"'), false, 'dispatch stays collapsed in more')
  assert.ok(html.includes('data-stage3-composer-recipient="none"'))
  assert.ok(html.includes('未连接主管'))
  assert.equal(html.includes('data-stage3-demo-toggle=""'), false, 'demo is not resident for ordinary users')
  assert.equal(html.includes('data-stage3-demo-corner'), false)
  assert.ok(html.includes('<footer class="no996-s3__hud">'))
  assert.ok(html.includes('选择已有工作群'))
  assert.equal(html.includes('data-stage3-native-composer'), false)
  assert.equal(html.includes('<textarea'), false)
  assert.equal(html.includes('data-stage3-dispatch-dialog'), false)
  assert.equal(html.includes('data-stage3-group'), false)

  const repeat = renderHome()
  assert.equal(repeat.html, html, 'SSR is deterministic for the same input')
})

test('Stage3Home SSR keeps every initial view and pinned-root mode', () => {
  const pin = 'no996:team:root:space-a'
  const cases = [
    ['plane', ['data-stage3-plane=""'], 'loading'],
    ['group', ['data-stage3-group=""'], 'loading'],
    ['team', ['data-stage3-team-view=""'], 'loading'],
    ['panorama', ['data-stage3-panorama=""'], 'loading'],
    ['island', ['data-stage3-island-wrap=""'], 'loading'],
  ]
  for (const [mode, markers, teamState] of cases) {
    const result = renderHome({ spaceId: 'space-a' }, { [pin]: 'root-abc123', [`${pin}:defaultMode`]: mode })
    assert.deepEqual(result.unexpected, [], `unexpected warnings for mode ${mode}`)
    const html = result.html
    assert.ok(html.includes(`data-stage3-mode="${mode}"`), `missing mode attr ${mode}`)
    assert.ok(html.includes(`data-stage3-view="${mode}"`), `missing view attr ${mode}`)
    assert.ok(html.includes('data-stage3-bound-session="root-abc123"'))
    assert.ok(html.includes(`data-stage3-team-state="${teamState}"`))
    if (mode !== 'team') assert.ok(html.includes(`id="no996-s3-tab-${mode}"`))
    else assert.equal(html.includes('data-stage3-mode-tab="team"'), false, 'team menu item lives inside more')
    for (const marker of markers) assert.ok(html.includes(marker), `missing marker ${marker} for mode ${mode}`)
  }

  const quick = renderHome({ spaceId: 'space-a' }, {
    [pin]: 'root-abc123', [`${pin}:defaultMode`]: 'plane', [`${pin}:default`]: 'quick',
  })
  assert.ok(quick.html.includes('data-stage3-plane=""'))
})

test('Stage3Home SSR honours an open official chat dock, throwing storage and slot composition', () => {
  const dockOpen = renderHome({
    spaceId: 'space-a',
    chatDock: { getSnapshot: () => ({ mode: 'dock' }), open: noop, close: noop },
  }, { 'no996:team:root:space-a': 'root-abc123' })
  assert.deepEqual(dockOpen.unexpected, [])
  assert.ok(dockOpen.html.includes('data-stage3-bound-session="root-abc123"'))
  assert.equal(dockOpen.html.includes('<footer class="no996-s3__hud">'), false)
  assert.equal(dockOpen.html.includes('选择已有工作群'), false)

  globalThis.localStorage = throwingStorage
  const denied = renderComponent(Stage3Home, BASE_HOME_PROPS, { allowKnown: true })
  assert.deepEqual(denied.unexpected, [])
  assert.ok(denied.html.includes('data-stage3-mode="panorama"'))
  assert.ok(denied.html.includes('data-stage3-bound-session=""'))

  const SessionProvider = ({ session, children }) => React.createElement('div', { 'data-test-provider': session?.id }, children)
  const renderSlot = (key, owner) => React.createElement('span', {
    'data-test-slot': key, 'data-preview': String(owner.previewOpen), 'data-transcript': String(owner.showTranscript),
  }, 'official-slot')
  const slot = renderHome({
    spaceId: 'space-a',
    SessionProvider, renderSlot,
  }, {})
  assert.deepEqual(slot.unexpected, [])
  assert.ok(slot.html.includes('选择已有工作群'))
  assert.equal(slot.html.includes('official-slot'), false, 'retained composer is mounted only by the client effect')
})

test('Stage3Home entry delegates pure config, models, panels and view blocks to home modules', () => {
  for (const moved of [
    'const modes =',
    'const DISPLAY_MODES',
    'const ARCH_ICONS',
    'export interface Stage3HomeProps',
    'export type NativeChatDockLike',
    'const DISPATCH_OVERLAY_STYLE',
    'function splitDispatchLines',
    'const describe =',
    'function formatSessionMeta',
    'function buildDemoBoardData',
    'function readPlan(',
    'const activeRunLabel = useMemo(() => {',
    'const detailRole = useMemo(() => {',
    'data-stage3-dispatch-dialog',
    'data-stage3-dispatch-preview',
    'no996-s3__archPop',
    'no996-s3__demoBarInline',
    'no996-s3__nativeComposerFallback',
    'data-stage3-group-member',
  ]) {
    assert.equal(STAGE3_HOME.includes(moved), false, `Stage3Home still owns ${moved}`)
  }
  for (const imported of [
    "from './home/config.ts'",
    "from './home/model.ts'",
    "from './home/types.ts'",
    "from './home/TopBar.tsx'",
    "from './home/HomeToasts.tsx'",
    "from './home/HomeFooter.tsx'",
    "from './home/DispatchDialog.tsx'",
    "from './home/ScenarioEditorDialog.tsx'",
    "from './home/useSessionRoster.ts'",
    "from './home/useChatDockOpen.ts'",
    "from './home/useIsomorphicLayoutEffect.ts'",
  ]) assert.ok(STAGE3_HOME.includes(imported), `Stage3Home missing import ${imported}`)
  assert.ok(STAGE3_HOME.includes('export type { NativeChatDockLike, Stage3HomeProps }'))
  assert.ok(STAGE3_HOME.includes('export function Stage3Home('))
  assert.equal(/\buseLayoutEffect\s*\(/.test(STAGE3_HOME), false, 'Stage3Home uses the SSR-safe layout effect helper')
  assert.equal(/<(textarea|input)\b/.test(STAGE3_HOME), false, 'Stage3Home adds no second input surface')
  assert.equal(STAGE3_HOME.includes('Stage3ComposerHost'), true)
  assert.ok(STAGE3_HOME.includes("import type { Stage3RunState } from './Stage3ComposerHost.tsx'"))
  assert.equal(STAGE3_HOME.includes("import { Stage3ComposerHost"), false)
  assert.equal(STAGE3_HOME.includes("renderSlot('no996.stage3.composer'"), false, 'composer slot lives in HomeFooter')

  const homeFooter = read(`${HOME_DIR}/HomeFooter.tsx`)
  assert.ok(homeFooter.includes("renderSlot('no996.stage3.composer'"))
  assert.ok(homeFooter.includes('data-stage3-native-composer=""'))
  assert.ok(homeFooter.includes('data-stage3-compact-preview='))
  assert.equal(/<(textarea|input)\b/.test(homeFooter), false, 'HomeFooter adds no second input surface')

  const sessionHook = read(`${HOME_DIR}/useSessionRoster.ts`)
  assert.ok(sessionHook.includes('return () => { stopList?.(); stopStatus?.() }'))
  const dockHook = read(`${HOME_DIR}/useChatDockOpen.ts`)
  assert.ok(dockHook.includes('return chatDock.subscribe?.(sync)'))
  assert.ok(dockHook.includes('return undefined'))
  const layoutHook = read(`${HOME_DIR}/useIsomorphicLayoutEffect.ts`)
  assert.ok(layoutHook.includes("typeof window !== 'undefined' ? useLayoutEffect : useEffect"))
  const pureModel = read(`${HOME_DIR}/model.ts`)
  assert.equal(/from 'react'|from 'react-dom/.test(pureModel), false)
  assert.equal(/document\.|window\./.test(pureModel), false)
  const pureConfig = read(`${HOME_DIR}/config.ts`)
  assert.equal(/from 'react'|from 'react-dom|lucide-react|localStorage/.test(pureConfig), false)
})

/* -------------------------------------------------------------------------- */
/* Real browser behavior: panels, dispatch receipt, subscriptions cleanup      */
/* -------------------------------------------------------------------------- */

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BROWSER_HARNESS = `
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { Stage3Home } from './plugins/workbench-brand/src/client/stage3/Stage3Home.tsx'
import brandCss from './plugins/workbench-brand/src/client/brand.css'
import stage3Css from './plugins/workbench-brand/src/client/stage3/stage3.css'
import collaborationCss from './plugins/workbench-brand/src/client/stage3/collaboration.css'

const baseStyle = document.createElement('style')
baseStyle.textContent = brandCss + '\\n' + stage3Css + '\\n' + collaborationCss
document.head.appendChild(baseStyle)

const state = {
  dockMode: 'closed',
  dockListener: null,
  dockSubscribed: 0,
  dockUnsubscribed: 0,
  listSubscribed: 0,
  listUnsubscribed: 0,
  statusSubscribed: 0,
  statusUnsubscribed: 0,
  opened: [],
  closed: 0,
  openConversations: 0,
  openPlugins: 0,
  root: null,
}
state.dock = {
  getSnapshot: () => ({ mode: state.dockMode }),
  open: (options) => { state.opened.push(options) },
  close: () => { state.closed += 1; state.dockMode = 'closed' },
  subscribe: (listener) => {
    state.dockSubscribed += 1
    state.dockListener = listener
    return () => { state.dockUnsubscribed += 1; if (state.dockListener === listener) state.dockListener = null }
  },
}
state.sessions = {
  list: {
    getSnapshot: () => ({ ids: ['root-live'], byId: { 'root-live': { id: 'root-live', title: '春季新品', updatedAt: 1700000000000 } } }),
    subscribe: () => { state.listSubscribed += 1; return () => { state.listUnsubscribed += 1 } },
  },
}
state.status = {
  getSnapshot: () => new Map([['root-live', { running: true }]]),
  subscribe: () => { state.statusSubscribed += 1; return () => { state.statusUnsubscribed += 1 } },
}
window.__s3state = state
window.__mountHome = () => {
  state.root = createRoot(document.getElementById('home'))
  state.root.render(React.createElement(Stage3Home, {
    spaceId: 'browser-space',
    openConversation: () => { state.openConversations += 1 },
    openPlugins: () => { state.openPlugins += 1 },
    sessions: state.sessions,
    sessionStatus: state.status,
    chatDock: state.dock,
    uiWorkspace: { openSession: () => {} },
  }))
}
window.__unmountHome = () => state.root.unmount()
window.__setDockMode = (mode) => { state.dockMode = mode; state.dockListener?.() }
`

test('browser: real Stage3Home panels, dispatch receipt and subscription cleanup stay wired', async (t) => {
  if (!existsSync(CHROME_PATH)) {
    t.skip(`Chrome not found at ${CHROME_PATH}`)
    return
  }
  const builtBrowser = await build({
    stdin: { contents: BROWSER_HARNESS, resolveDir: repoRoot, loader: 'tsx', sourcefile: 'stage3-home-browser-harness.tsx' },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    jsx: 'automatic',
    loader: { '.css': 'text', '.webp': 'dataurl' },
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [stubPrimitives],
    logLevel: 'silent',
  })
  const bundleCode = builtBrowser.outputFiles[0].text
  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] })
  const context = await browser.newContext({ viewport: { width: 1360, height: 940 } })
  const page = await context.newPage()
  const pageErrors = []
  const batchCalls = []
  const planDigest = 'b'.repeat(64)
  const rpcCalls = []
  let projection = { agentPreset: 'no996-team-lead', enabled: true, tasks: [], members: [] }
  page.on('pageerror', (error) => pageErrors.push(error?.stack || String(error)))
  try {
    await page.route('**/*', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.href === 'http://127.0.0.1/') {
        return route.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: '<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><main id="home" style="height:100vh;container:no996-stage / inline-size"></main></body></html>',
        })
      }
      if (url.pathname === '/favicon.ico') return route.fulfill({ status: 204, body: '' })
      if (url.origin !== 'http://127.0.0.1') return route.abort()
      if (url.pathname === '/local/v1/stage3/batch/preview' || url.pathname === '/local/v1/stage3/batch/confirm') {
        const body = request.postDataJSON()
        batchCalls.push({ method: request.method(), path: url.pathname, body })
        if (url.pathname.endsWith('/preview')) {
          return route.fulfill({ json: { ok: true, data: { valid: true, planDigest, issues: [] } } })
        }
        const steps = body.rows.map(row => row.rowId)
        const members = steps.map((name, index) => ({ id: `child-${name}-${index}`, name, label: name, mode: 'continuable', agentPreset: 'no996-text' }))
        const taskIds = steps.map((_, index) => `task-${index + 1}`)
        projection = {
          agentPreset: 'no996-team-lead',
          enabled: true,
          tasks: taskIds.map((id, index) => ({ id, status: 'pending', subject: `任务 ${index + 1}`, ownerId: members[index].id })),
          members,
        }
        const rows = body.rows.map(({ rowId, actionId }, index) => ({ rowId, actionId, memberId: members[index].id, taskId: taskIds[index] }))
        return route.fulfill({ json: { ok: true, data: {
          status: 'accepted', rootSessionId: body.leadSessionId, planDigest: body.planDigest, clientMutationId: body.clientMutationId, rows,
        } } })
      }
      if (url.pathname.startsWith('/api/')) {
        const { rpcId, method, payload } = request.postDataJSON()
        const args = payload?.args ?? {}
        rpcCalls.push({ method, args })
        let value = null
        if (method === 'session/projections') {
          if (args.request?.sessionId === 'root-live') {
            value = {
              values: {
                agentPreset: projection.agentPreset,
                agentTeam: { enabled: projection.enabled, tasks: projection.tasks },
                subagentCatalog: projection.members,
              },
            }
          } else {
            value = { values: { agentPreset: 'no996-text' } }
          }
        } else if (method === 'session/create') {
          value = { sessionId: 'lead-new', agentPreset: args.request?.agentPreset }
        } else if (method === 'agentTeams/setEnabled') {
          if (args.agentId === 'root-live') projection = { ...projection, enabled: args.enabled !== false }
          value = true
        }
        return route.fulfill({ json: { type: 'server-response', rpcId, result: { ok: true, value } } })
      }
      return route.fulfill({ status: 404, body: '' })
    })
    await page.goto('http://127.0.0.1/')
    await page.evaluate(() => {
      localStorage.clear()
      localStorage.setItem('no996:team:root:browser-space', 'root-live')
      localStorage.setItem('no996:team:root:browser-space:defaultMode', 'plane')
    })
    await page.addScriptTag({ content: bundleCode })
    await page.evaluate(() => { window.__styleCountBefore = document.querySelectorAll('style').length })
    await page.evaluate(() => window.__mountHome())
    await page.locator('[data-stage3-team-state="ready"]').waitFor()

    const mounted = await page.evaluate(() => {
      const s = window.__s3state
      return { dockSubscribed: s.dockSubscribed, listSubscribed: s.listSubscribed, statusSubscribed: s.statusSubscribed }
    })
    assert.deepEqual(mounted, { dockSubscribed: 1, listSubscribed: 1, statusSubscribed: 1 })
    assert.equal(await page.locator('[data-stage3-composer-recipient]').getAttribute('data-stage3-composer-recipient'), 'lead')
    const openMore = async () => {
      await page.locator('[data-stage3-more-trigger]').click()
      await page.locator('[role="menu"][aria-label="本页操作"]').waitFor()
    }
    const closeMoreWithEscape = async () => {
      await page.keyboard.press('Escape')
      await page.locator('[role="menu"][aria-label="本页操作"]').waitFor({ state: 'detached' })
    }
    assert.equal(await page.locator('[data-stage3-home]').count(), 1)
    assert.equal(await page.locator('.no996-s3__archTrigger').count(), 0)

    // Architecture lives inside more: three plans, choose quick, persist default, Escape closes + restores focus.
    await openMore()
    await page.locator('[data-stage3-more-action="architecture"]').click()
    await page.locator('[data-team-plan="quick"]').waitFor()
    assert.equal(await page.locator('[data-team-plan]').count(), 3)
    assert.match(await page.locator('[data-stage3-more-action="architecture"]').innerText(), /团队架构：图文协作/)
    await page.locator('[data-team-plan="quick"]').click()
    await page.locator('[data-team-plan]').waitFor({ state: 'detached' })
    assert.match(await page.locator('[data-stage3-more-action="architecture"]').innerText(), /团队架构：快速创作/)
    await page.locator('[data-stage3-more-action="architecture"]').click()
    await page.locator('.no996-s3__archSetDefault').click()
    assert.equal(await page.evaluate(() => localStorage.getItem('no996:team:root:browser-space:default')), 'quick')
    assert.equal((await page.locator('.no996-s3__archSetDefault').innerText()).trim(), '当前已是默认架构')
    assert.equal(await page.locator('.no996-s3__archSetDefault').isDisabled(), true)
    await page.keyboard.press('Escape')
    await page.locator('[data-team-plan]').waitFor({ state: 'detached' })
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-stage3-more-action') === 'architecture')
    await closeMoreWithEscape()
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-stage3-more-trigger'))

    // View menu: star persists default, item switches the real view.
    await page.locator('#no996-s3-tab-plane').click()
    await page.locator('[role="menu"][aria-label="切换展示形式"]').waitFor()
    await page.locator('[aria-label="将工作群设为默认视图"]').click()
    assert.equal(await page.evaluate(() => localStorage.getItem('no996:team:root:browser-space:defaultMode')), 'group')
    await page.locator('.no996-s3__toast').filter({ hasText: '已将「工作群」设为默认视图' }).waitFor()
    await page.locator('[role="menuitemradio"]').filter({ hasText: '工作群' }).click()
    await page.locator('[data-stage3-group]').waitFor()
    assert.equal(await page.locator('[data-stage3-root]').getAttribute('data-stage3-mode'), 'group')
    await openMore()
    await page.locator('#no996-s3-tab-team').click()
    await page.locator('[data-stage3-team-view]').waitFor()
    assert.equal(await page.locator('[data-stage3-root]').getAttribute('data-stage3-mode'), 'team')
    await page.locator('#no996-s3-tab-group').click()
    await page.locator('[role="menuitemradio"]').filter({ hasText: '平面指挥' }).click()
    await page.locator('[data-stage3-plane]').waitFor()
    assert.equal(await page.locator('[data-stage3-root]').getAttribute('data-stage3-mode'), 'plane')

    // More menu closes with Escape and restores focus to its trigger.
    await openMore()
    await closeMoreWithEscape()
    await page.waitForFunction(() => document.activeElement?.hasAttribute('data-stage3-more-trigger'))

    // Dispatch dialog: focus, preview, Escape restore, one confirmation and a real receipt.
    const dialog = page.locator('[data-stage3-dispatch-dialog]')
    const confirm = page.locator('[data-stage3-dispatch-confirm]')
    await openMore()
    await page.locator('[data-stage3-dispatch-open="more"]').click()
    await dialog.waitFor()
    await page.waitForFunction(() => document.activeElement?.getAttribute('data-stage3-dispatch-instruction') === '')
    assert.equal(await confirm.isDisabled(), true)
    await page.locator('[data-stage3-dispatch-instruction]').fill('为通勤杯写 3 条小红书标题')
    await page.waitForFunction(() => document.querySelector('[data-stage3-dispatch-confirm]')?.disabled === false)
    assert.ok((await page.locator('[data-stage3-dispatch-preview]').innerText()).includes('为通勤杯写 3 条小红书标题'))
    assert.match(await page.locator('[data-stage3-dispatch-recipient]').innerText(), /将发给：团队主管/)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached' })
    assert.equal(batchCalls.length, 0)
    await openMore()
    await page.locator('[data-stage3-dispatch-open="more"]').click()
    await dialog.waitFor()
    await page.locator('[data-stage3-dispatch-instruction]').fill('为通勤杯写 3 条小红书标题，每条不超过 20 字')
    await page.waitForFunction(() => document.querySelector('[data-stage3-dispatch-confirm]')?.disabled === false)
    const instruction = await page.locator('[data-stage3-dispatch-preview]').textContent()
    assert.ok(instruction.includes('为通勤杯写 3 条小红书标题，每条不超过 20 字'))
    const rows = buildStudioBatchTemplate('quick', { topic: instruction, draftText: instruction })
    await confirm.click()
    await page.waitForFunction(() => !document.querySelector('[data-stage3-dispatch-dialog]') || document.querySelector('[data-stage3-dispatch-error]'))
    assert.deepEqual(await page.locator('[data-stage3-dispatch-error]').allTextContents(), [],
      `expected a valid receipt after ${batchCalls.map(call => call.path).join(' → ')}`)
    await dialog.waitFor({ state: 'detached' })
    const clientMutationId = batchCalls[1]?.body.clientMutationId
    assert.match(clientMutationId, /\S/)
    assert.deepEqual(batchCalls, [
      { method: 'POST', path: '/local/v1/stage3/batch/preview', body: { rows, leadSessionId: 'root-live' } },
      { method: 'POST', path: '/local/v1/stage3/batch/confirm', body: { rows, leadSessionId: 'root-live', planDigest, clientMutationId } },
    ])
    await page.locator('.no996-s3__toast').filter({ hasText: '已受理 1 项任务，可在工作群查看进度。' }).waitFor()
    await openMore()
    await page.locator('[data-stage3-dispatch-open="more"]').click()
    await page.locator('[data-stage3-dispatch-last-receipt]').waitFor()
    assert.ok((await page.locator('[data-stage3-dispatch-last-receipt]').innerText())
      .includes('上次派工回执：已受理 1 项任务（快速创作，任务 task-1）。受理不代表任务已完成。'))
    await dialog.getByRole('button', { name: '取消' }).click()
    await dialog.waitFor({ state: 'detached' })
    assert.equal(batchCalls.length, 2, 'reopening does not preview or confirm again')

    // Demo controls and scenario JSON editor.
    await openMore()
    await page.locator('[data-stage3-demo-toggle]').click()
    await page.locator('[data-stage3-demo-bar]').waitFor()
    await page.locator('[data-stage3-demo-corner]').waitFor()
    assert.match(await page.locator('.no996-s3__demoBarBadge').innerText(), /^演示 1\/\d+$/)
    await page.locator('[data-stage3-demo-next]').click()
    await page.waitForFunction(() => document.querySelector('.no996-s3__demoBarBadge')?.textContent?.startsWith('演示 2/'))
    await page.locator('[data-stage3-demo-edit]').click()
    const scenarioDialog = page.getByRole('dialog', { name: '替换演示剧本 JSON' })
    await scenarioDialog.waitFor()
    await scenarioDialog.getByRole('button', { name: '取消' }).click()
    await scenarioDialog.waitFor({ state: 'detached' })
    await openMore()
    await page.locator('[data-stage3-demo-toggle]').click()
    await page.locator('[data-stage3-demo-bar]').waitFor({ state: 'detached' })
    await page.locator('[data-stage3-demo-corner]').waitFor({ state: 'detached' })

    // Chat dock subscription mirrors into the footer; unmount releases every subscription + injected style.
    await page.evaluate(() => window.__setDockMode('dock'))
    await page.locator('footer.no996-s3__hud').waitFor({ state: 'detached' })
    await page.evaluate(() => window.__setDockMode('closed'))
    await page.locator('footer.no996-s3__hud').waitFor()
    await page.evaluate(() => window.__unmountHome())
    await page.waitForFunction(() => window.__s3state.dockUnsubscribed === 1)
    const cleanup = await page.evaluate(() => {
      const s = window.__s3state
      return {
        dockUnsubscribed: s.dockUnsubscribed,
        listUnsubscribed: s.listUnsubscribed,
        statusUnsubscribed: s.statusUnsubscribed,
        stylesBefore: window.__styleCountBefore,
        stylesNow: document.querySelectorAll('style').length,
      }
    })
    assert.equal(cleanup.dockUnsubscribed, 1)
    assert.equal(cleanup.listUnsubscribed, 1)
    assert.equal(cleanup.statusUnsubscribed, 1)
    assert.equal(cleanup.stylesNow, cleanup.stylesBefore)
    assert.equal(rpcCalls.filter((call) => call.method === 'session/projections' && call.args?.request?.sessionId === 'root-live').length >= 1, true)
    assert.deepEqual(pageErrors, [])
  } finally {
    await browser.close()
  }
})
