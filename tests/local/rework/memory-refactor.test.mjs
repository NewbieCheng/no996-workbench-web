/**
 * D1 记忆插件前端拆分契约（memory client refactor）。
 *
 * Covers the extracted pure config/logic modules, form/filter helpers, the
 * official session-activity row builders, SSR of the read-only detail views
 * and setup view, and the slot/store behavior of the client entry. No real
 * Host, network, browser or model is involved: the SSR tests stub only the
 * shared UI shell and official primitives, while fetch is faked in-process
 * for the session-store read path.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const CLIENT_DIR = 'plugins/workbench-memory/src/client'
const MEMORY_DIR = `${CLIENT_DIR}/memory`
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const render = (Component, props = {}) => renderToStaticMarkup(React.createElement(Component, props))

/* ------------------------- shared UI / primitives stubs ------------------- */

const UI_STUB = [
  "import * as React from 'react'",
  'const h = React.createElement',
  'function attributes(props) {',
  '  const out = {}',
  '  for (const [key, value] of Object.entries(props || {})) {',
  "    if (['children', 'label', 'icon', 'hint', 'action', 'footer', 'inputData', 'triggerData', 'title'].includes(key)) continue",
  "    if (key.startsWith('data-') || key.startsWith('aria-') || key === 'id' || key === 'role' || key === 'className') out[key] = value",
  '  }',
  "  if (props && props.value !== undefined && props.value !== null) out['data-stub-value'] = String(props.value)",
  "  if (props && props.disabled) out['data-stub-disabled'] = ''",
  "  if (props && props.checked) out['data-stub-checked'] = String(props.checked)",
  '  return out',
  '}',
  "function make(tag) {",
  '  return function StubComponent(props) {',
  '    props = props || {}',
  '    const attrs = attributes(props)',
  '    if (props.inputData) Object.assign(attrs, props.inputData)',
  '    if (props.triggerData) Object.assign(attrs, props.triggerData)',
  '    const children = []',
  "    if (typeof props.label === 'string' && props.label) children.push(h('span', { key: 'label' }, props.label))",
  "    if (typeof props.title === 'string' && props.title) children.push(h('span', { key: 'title' }, props.title))",
  "    if (props.icon) children.push(h('span', { key: 'icon' }, props.icon))",
  "    if (props.hint) children.push(h('span', { key: 'hint' }, props.hint))",
  "    if (props.children !== undefined) children.push(h(React.Fragment, { key: 'children' }, props.children))",
  "    if (props.action) children.push(h('span', { key: 'action' }, props.action))",
  "    if (props.footer) children.push(h('span', { key: 'footer' }, props.footer))",
  "    return h(tag, attrs, children)",
  '  }',
  '}',
  "export const PageShell = make('section')",
  "export const PageHeader = make('header')",
  "export const PageBody = make('main')",
  "export const SideSheet = make('div')",
  "export const SearchField = make('div')",
  "export const Select = make('div')",
  "export const Input = make('div')",
  "export const TextArea = make('div')",
  "export const Button = make('span')",
  "export const IconButton = make('span')",
  "export const Pressable = make('span')",
  "export const Chip = make('span')",
  "export const Banner = make('div')",
  "export const EmptyState = make('div')",
  "export const InfoHelp = make('span')",
  "export const SkeletonRows = make('div')",
  "export const Skeleton = make('div')",
  "export const StatsStrip = make('div')",
  "export const NavRow = make('div')",
  "export function Switch({ checked, onChange, label, disabled, className = '' }) { return h('span', { className: ('wb-switch ' + className).trim(), 'data-stub-switch': checked ? 'true' : 'false', 'data-stub-checked': String(Boolean(checked)), 'data-stub-disabled': disabled ? '' : undefined, onClick: () => onChange && onChange(!checked) }, label ? h('span', { key: 'label' }, label) : null) }",
  'export function acquireSharedStyle() { return function release() {} }',
].join('\n')

const PRIMITIVES_STUB = [
  "import * as React from 'react'",
  'const h = React.createElement',
  'function icon(name) {',
  '  return function StubIcon(props) {',
  "    return h('svg', { 'data-stub-icon': name, 'aria-hidden': 'true', width: (props && props.size) || 16, height: (props && props.size) || 16 })",
  '  }',
  '}',
  "export const IconChevronLeftOutlineRegular = icon('chevron-left')",
  "export const IconClockOutlineRegular = icon('clock')",
  "export const IconCloseOutlineRegular = icon('close')",
  "export const IconDatabaseOutlineRegular = icon('database')",
  "export const IconEditOutlineRegular = icon('edit')",
  "export const IconPauseOutlineRegular = icon('pause')",
  "export const IconPlayOutlineRegular = icon('play')",
  "export const IconPlusOutlineRegular = icon('plus')",
  "export const IconRefreshOutlineRegular = icon('refresh')",
  "export const IconRightUpOutlineRegular = icon('right-up')",
  "export const IconSearchOutlineRegular = icon('search')",
  "export const IconFolderOpenOutlineRegular = icon('folder-open')",
  "export const IconSlidersTwoOutlineRegular = icon('sliders')",
  "export const IconSparkleRegular = icon('sparkle')",
  "export const IconUserOutlineRegular = icon('user')",
  "export const IconWarningOutlineRegular = icon('warning')",
  "export const IconCheckOutlineRegular = icon('check')",
  "export const IconChevronDownOutlineRegular = icon('chevron-down')",
  "export const IconChevronRightOutlineRegular = icon('chevron-right')",
  "export const IconInfoOutlineRegular = icon('info')",
  'export function Tooltip(props) {',
  "  return h('span', { 'data-stub-tooltip': props && props.label }, props && props.children)",
  '}',
  'export function Switch(props) {',
  "  return h('span', { 'data-stub-switch': props && props.checked ? 'true' : 'false' })",
  '}',
  'export function Modal(props) {',
  "  return h('div', { 'data-stub-modal': '' }, props && props.children)",
  '}',
].join('\n')

const stubPlugin = {
  name: 'memory-ui-stubs',
  setup(buildApi) {
    buildApi.onResolve({ filter: /shared\/workbench-ui\/client\/ui$/ }, () => ({ path: 'stub-ui', namespace: 'memory-stub' }))
    buildApi.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'stub-primitives', namespace: 'memory-stub' }))
    buildApi.onLoad({ filter: /.*/, namespace: 'memory-stub' }, (args) => ({
      contents: args.path === 'stub-ui' ? UI_STUB : PRIMITIVES_STUB,
      loader: 'js',
    }))
  },
}

async function loadModule(relative, { stub = false } = {}) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: stub ? [stubPlugin] : [],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const labels = await loadModule(`${MEMORY_DIR}/labels.ts`)
const autoModel = await loadModule(`${MEMORY_DIR}/auto-model.ts`)
const filters = await loadModule(`${MEMORY_DIR}/filters.ts`)
const activityModel = await loadModule(`${MEMORY_DIR}/activity-model.ts`)
const detailViews = await loadModule(`${MEMORY_DIR}/activity-detail-views.tsx`, { stub: true })
const autoViews = await loadModule(`${MEMORY_DIR}/auto-views.tsx`, { stub: true })
const setupView = await loadModule(`${MEMORY_DIR}/setup-view.tsx`, { stub: true })
const clientEntry = await loadModule(`${CLIENT_DIR}/index.tsx`, { stub: true })

/* --------------------------------- fixtures ------------------------------- */

const baseState = (overrides = {}) => ({
  meta: { configured: true, rootSource: 'settings', rootLocked: false },
  phase: 'ready',
  error: null,
  auto: null,
  autoError: null,
  binding: null,
  bindingUnavailable: false,
  bindingError: null,
  traces: [],
  traceTotal: 0,
  traceError: null,
  pendingCount: null,
  snapshotError: null,
  pauseBusy: false,
  pauseError: null,
  aggregateBusy: false,
  aggregateError: null,
  restoreBusy: null,
  restoreError: null,
  ...overrides,
})

const SAMPLE_AUTO = {
  configured: true,
  native: true,
  nativeTurnInjection: true,
  paused: false,
  aggregateEnabled: false,
  knowledgeAvailable: true,
  settings: {
    autoRecall: true,
    shortNotes: true,
    autoAggregate: false,
    retentionDays: 7,
    revision: 4,
    contextBudget: 1200,
    maxRecallItems: 6,
  },
  turns: [
    {
      turn: 3,
      turnKey: 'turn-k3',
      status: 'completed',
      recallOutcome: 'assembled',
      claimedAt: '2026-12-19T10:00:00Z',
      createdAt: '2026-12-19T09:59:00Z',
      completedReason: 'completed',
      aggregate: { state: 'not_requested', reason: 'auto_aggregate_off' },
      items: [
        { id: 'm1', kind: 'memory', stage: 'carried', title: '偏好', chars: 12, referenced: true, rel: 'memory/pref.md' },
        { id: 'k1', kind: 'knowledge', stage: 'assembled', title: '产品资料', chars: 34, needsReview: true },
      ],
      retrieved: [{ kind: 'memory', id: 'm1' }, { kind: 'knowledge', rel: 'kb/a.md' }],
      referenced: ['m1'],
    },
    {
      turn: 2,
      turnKey: 'turn-k2',
      status: 'skipped',
      recallOutcome: 'skipped',
      claimedAt: '2026-12-18T10:00:00Z',
      items: [],
    },
  ],
  notes: [
    {
      id: 'n1',
      state: 'needsReview',
      needsReview: true,
      createdAt: '2026-12-19T10:05:00Z',
      expiresAt: '2026-12-26T10:05:00Z',
      goal: '目标A',
      result: '结果A',
      unfinished: ['未完成1', '未完成2'],
      sources: [{ title: '来源1' }, { rel: 's/2.md' }, { id: 's3' }, { title: '来源4' }, { title: '来源5' }],
    },
    {
      id: 'n2',
      state: 'active',
      createdAt: '2026-12-18T10:05:00Z',
      goal: '',
      result: '',
      unfinished: [],
    },
  ],
  receipts: [
    {
      id: 'r1',
      toolName: 'codex_image_generate',
      status: 'delivered',
      createdAt: '2026-12-19T10:10:00Z',
      attachments: [{ name: 'a.png' }, { ref: 'b.png' }],
    },
    {
      id: 'r2',
      toolName: 'codex_image_generate',
      status: 'delivered',
      createdAt: '2026-12-18T10:10:00Z',
      attachments: [],
    },
  ],
  sources: {
    s1: { id: 's1', rel: 'kb/a.md', title: 'A', state: 'stale', reason: 'stale_reason' },
  },
}

const SAMPLE_BINDING = {
  revision: 2,
  updatedAt: '2026-12-19T09:00:00Z',
  scope: { personaId: 'p1', productId: 'prod', channel: 'c', projectId: 'pj' },
}

const SAMPLE_TRACES = [
  {
    traceId: 't1',
    outcome: 'provided',
    createdAt: '2026-12-19T10:03:00Z',
    usedChars: 120,
    budgetChars: 800,
    items: [{ id: 'd1', revision: 1, title: 'x', chars: 10, reasons: ['相关'] }],
    referencedIds: ['d1'],
  },
]

/* --------------------------------- tests --------------------------------- */

test('labels: display config stays exact and unknown codes are never guessed', () => {
  assert.deepEqual(labels.AUTO_STAGE_LABEL, {
    retrieved: '检索命中',
    assembled: '已组装',
    carried: '已实际携带',
  })
  assert.deepEqual(labels.AUTO_KIND_LABEL, { memory: '记忆', knowledge: '知识库', note: '短摘记' })
  assert.equal(labels.AUTO_REASON_LABEL.auto_aggregate_off, '全局归集开关关闭（默认关闭）')
  assert.equal(labels.AUTO_AGGREGATE_LABEL.aggregated, '已归集到知识库收集箱')
  assert.equal(labels.ROOT_SOURCE_LABEL.settings, '插件设置 · 已持久化到 Host 设置文件')
  assert.ok(labels.ROOT_ERROR_MESSAGE.DATA_ROOT_NOT_ABSOLUTE.includes('绝对路径'))
  assert.equal(labels.SCOPE_LABEL.project, '项目')
  assert.equal(Object.prototype.hasOwnProperty.call(labels.AUTO_REASON_LABEL, 'custom_reason'), false)
  assert.equal(autoModel.autoReasonLabel('custom_reason'), 'custom_reason')
  assert.equal(autoModel.autoReasonLabel(null), '—')
})

test('auto-model: stage counts, turn ordering, receipts and review sources use real fields only', () => {
  const counts = autoModel.autoStageCounts({
    items: [
      { id: 'a', kind: 'memory', stage: 'retrieved' },
      { id: 'b', kind: 'knowledge', stage: 'assembled' },
      { id: 'c', kind: 'note', stage: 'carried', referenced: true },
      { id: 'd', kind: 'memory', stage: 'carried' },
    ],
    retrieved: [
      { kind: 'memory', id: 'a' },
      { kind: 'knowledge', rel: 'k1' },
      { kind: 'note', id: 'c' },
    ],
    referenced: ['c'],
  })
  assert.deepEqual(counts, { retrieved: 5, assembled: 3, carried: 2, referenced: 1 })
  assert.deepEqual(autoModel.autoStageCounts({}), { retrieved: 0, assembled: 0, carried: 0, referenced: 0 })
  assert.deepEqual(
    autoModel.autoStageCounts({
      items: [{ id: 'x', stage: 'carried', referenced: true }, { id: 'y', stage: 'retrieved', referenced: true }],
    }),
    { retrieved: 2, assembled: 1, carried: 1, referenced: 2 },
    'referenced takes the max of explicit array length and per-item flags',
  )

  assert.equal(autoModel.latestAutoTurn(null), null)
  assert.equal(
    autoModel.latestAutoTurn([null, 'x', { createdAt: '2026-12-18T10:00:00Z' }, { claimedAt: '2026-12-19T10:00:00Z', createdAt: '2026-12-01T10:00:00Z' }]).claimedAt,
    '2026-12-19T10:00:00Z',
    'claimedAt takes precedence over createdAt',
  )
  assert.deepEqual(
    autoModel.sortedAutoTurns({ turns: [{ turnKey: 'a', claimedAt: '2026-12-18T00:00:00Z' }, { turnKey: 'b', createdAt: '2026-12-19T00:00:00Z' }, null] }).map((t) => t.turnKey),
    ['b', 'a'],
  )
  assert.deepEqual(
    autoModel.sortedAutoNotes({ notes: [{ id: 'old', createdAt: '2026-12-18T00:00:00Z' }, { id: 'new', createdAt: '2026-12-19T00:00:00Z' }, 'x'] }).map((n) => n.id),
    ['new', 'old'],
  )
  assert.deepEqual(
    autoModel.sortedAutoReceipts({ receipts: [{ id: 'old', createdAt: '2026-12-18T00:00:00Z' }, { id: 'new', createdAt: '2026-12-19T00:00:00Z' }] }).map((n) => n.id),
    ['new', 'old'],
  )
  assert.deepEqual(
    autoModel.latestTurnItems(SAMPLE_AUTO).map((item) => item.id),
    ['m1', 'k1'],
  )

  assert.equal(autoModel.receiptEffectiveStatus({ status: 'delivered', attachments: [{ name: 'a.png' }] }), 'delivered')
  assert.equal(autoModel.receiptEffectiveStatus({ status: 'delivered', attachments: [] }), 'failed')
  assert.equal(autoModel.receiptEffectiveStatus({ status: 'delivered', attachments: ['not-an-object'] }), 'failed')
  assert.equal(autoModel.receiptEffectiveStatus({ status: 'failed', attachments: [{ name: 'a.png' }] }), 'failed')
  assert.deepEqual(autoModel.receiptAttachments({ attachments: [{ name: 'a.png' }, null, 'x'] }), [{ name: 'a.png' }])
  assert.equal(
    autoModel.receiptFailureText({ status: 'delivered', attachments: [] }),
    '成功回执缺少真实附件引用，不算交付',
  )
  assert.equal(
    autoModel.receiptFailureText({ status: 'failed' }),
    '工具未返回可交付结果（未提供失败原因）',
  )
  assert.equal(autoModel.receiptFailureText({ status: 'failed', failureReason: '渲染失败' }), '渲染失败')
  assert.equal(autoModel.receiptFailureText({ status: 'delivered', attachments: [{ name: 'a.png' }] }), null)

  const overview = {
    sources: {
      s1: { id: 's1', rel: 'a.md', title: 'A', state: 'stale' },
      s2: { id: 's2', rel: 'b.md', title: 'B', state: 'ok' },
      s3: { id: 's3', rel: 'c.md', state: 'missing' },
      s4: { id: 's4', rel: 'd.md', title: 'D', available: false },
      s5: { id: 's5', rel: 'e.md', title: 'E', state: 'invalid' },
    },
    turns: [
      { items: [{ kind: 'knowledge', id: 's1', rel: 'a.md', stale: true }] },
      { retrieved: [{ kind: 'knowledge', id: 's6', title: 'F', needsReview: true }, { kind: 'memory', id: 'm1', stale: true }] },
    ],
  }
  const review = autoModel.collectReviewSources(overview)
  assert.deepEqual(review.map((s) => s.id), ['s1', 's3', 's4', 's5', 's6'])
  assert.equal(review[0].title, 'A')
  assert.equal(review[1].title, 'c.md', 'missing title falls back to rel then id')
  assert.equal(review[4].state, 'needsReview')
  assert.equal(review[4].title, 'F')
  assert.equal(review[4].rel, null, 'turn items without rel/sourceKey keep a null rel')
  assert.deepEqual(autoModel.collectReviewSources({ sources: [] }), [])
  assert.equal(autoModel.reviewSourceBadge({ state: 'missing' }), '来源缺失')
  assert.equal(autoModel.reviewSourceBadge({ state: 'unavailable' }), '来源不可用')
  assert.equal(autoModel.reviewSourceBadge({ stale: true }), '来源已失效')
  assert.equal(autoModel.reviewSourceBadge({ needsReview: true }), '待复核')
  assert.equal(autoModel.reviewSourceBadge({}), '待复核')

  assert.equal(autoModel.formatTime(''), '—')
  assert.equal(autoModel.formatTime('not-a-date'), 'not-a-date')
  assert.equal(
    autoModel.formatTime('2026-12-19T10:00:00Z'),
    new Date('2026-12-19T10:00:00Z').toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
  )
  assert.equal(autoModel.formatChars(3, 10), '3 / 10 字符')
  assert.equal(
    autoModel.describeScope({ personaId: 'p', productId: 'q', channel: 'c', projectId: 'j' }),
    'persona=p · product=q · channel=c · project=j',
  )
  assert.equal(autoModel.describeScope({}), '通用（未绑定任何范围）')
  assert.equal(autoModel.truncate('  a   b  ', 10), 'a b')
  assert.equal(autoModel.truncate('12345', 3), '123…')

  assert.deepEqual(autoModel.autoFormFromSettings(null), {
    autoRecall: true,
    shortNotes: true,
    autoPropose: true,
    autoAggregate: false,
    retentionDays: '7',
  })
  assert.deepEqual(
    autoModel.autoFormFromSettings(
      { autoRecall: false, shortNotes: false, autoAggregate: true, retentionDays: 30 },
      null,
    ),
    { autoRecall: false, shortNotes: false, autoPropose: false, autoAggregate: true, retentionDays: '30' },
    'legacy settings without autoPropose inherit the effective shortNotes value',
  )
  assert.equal(
    autoModel.autoFormFromSettings({ shortNotes: true }, null).autoPropose,
    true,
    'legacy shortNotes=true inherits autoPropose=true',
  )
  assert.equal(
    autoModel.autoFormFromSettings({ shortNotes: false, autoPropose: true }, null).autoPropose,
    true,
    'explicit autoPropose stays independent from shortNotes',
  )
  assert.equal(
    autoModel.autoFormFromSettings({ shortNotes: true, autoPropose: false }, null).autoPropose,
    false,
    'explicit autoPropose=false stays independent from shortNotes',
  )
  assert.deepEqual(
    autoModel.autoFormFromSettings(
      { autoRecall: 'yes', retentionDays: 0 },
      { autoRecall: false, shortNotes: true, autoPropose: false, autoAggregate: true, retentionDays: '9' },
    ),
    { autoRecall: false, shortNotes: true, autoPropose: false, autoAggregate: true, retentionDays: '9' },
    'invalid fields keep the previous form values instead of resetting',
  )
  assert.equal(autoModel.parseRetentionDays('1'), 1)
  assert.equal(autoModel.parseRetentionDays('365'), 365)
  for (const invalid of ['0', '366', '1.5', 'abc', '', '-2']) assert.equal(autoModel.parseRetentionDays(invalid), null)
  assert.deepEqual(
    autoModel.buildAutoSettingsPayload({ autoRecall: false, shortNotes: true, autoAggregate: false, retentionDays: '30' }, 7),
    { autoRecall: false, shortNotes: true, autoPropose: true, autoAggregate: false, retentionDays: 30, expectedRevision: 7 },
  )
  assert.equal(
    'expectedRevision' in
      autoModel.buildAutoSettingsPayload({ autoRecall: true, shortNotes: true, autoAggregate: false, retentionDays: '7' }, '7'),
    false,
  )
  assert.equal(
    autoModel.buildAutoSettingsPayload({ autoRecall: true, shortNotes: true, autoAggregate: false, retentionDays: '0' }, 7),
    null,
  )
  assert.deepEqual(autoModel.buildAutoProposeSettingsPayload(false, 12), { autoPropose: false, expectedRevision: 12 })
  assert.deepEqual(autoModel.buildAutoProposeSettingsPayload(true, '12'), { autoPropose: true })
})

test('auto-model: learning activities prefer candidates, fall back to proposals, and never invent sources', () => {
  const proposals = [
    {
      id: 'p-pending',
      status: 'pending',
      sourceKind: 'conversation',
      createdAt: '2026-12-23T03:57:00.000Z',
      reviewedAt: null,
      proposed: { title: '活动文案不要太夸张', body: '先说清参加者能学到什么。\n第二行不应进入首行摘要。' },
    },
    {
      id: 'p-accepted',
      status: 'accepted',
      sourceKind: 'manual',
      createdAt: '2026-12-22T08:20:00.000Z',
      reviewedAt: '2026-12-22T08:25:00.000Z',
      proposed: { title: '朋友圈写作偏好', body: '写朋友圈时，用自然的语气。' },
    },
    {
      id: 'p-rejected',
      status: 'rejected',
      sourceKind: 'document',
      createdAt: '2026-12-21T08:20:00.000Z',
      reviewedAt: '2026-12-21T08:30:00.000Z',
      proposed: { title: '旧标题规则', body: '少用感叹号。' },
    },
  ]
  const candidates = [
    { proposalId: 'p-pending', state: 'proposed', turnKey: 'turn-a', title: '候选标题不应覆盖提案', createdAt: '2026-12-23T03:57:00.000Z' },
    { proposalId: 'p-accepted', state: 'proposed', turnKey: 'turn-b', title: '候选标题', createdAt: '2026-12-22T08:20:00.000Z' },
    { proposalId: null, state: 'duplicate', turnKey: 'turn-duplicate', title: '重复候选', createdAt: '2026-12-23T04:00:00.000Z' },
    { proposalId: 'p-missing', state: 'proposed', turnKey: 'turn-missing', title: '尚未同步的候选', body: '候选正文首行\n第二行', createdAt: '2026-12-23T04:05:00.000Z' },
  ]
  const notes = [{ turnKey: 'turn-a', goal: '活动邀请文案', createdAt: '2026-12-23T03:57:00.000Z' }]
  const activities = autoModel.buildLearningActivities({ candidates, proposals, notes })
  assert.deepEqual(activities.map((item) => item.proposalId), ['p-missing', 'p-pending', 'p-accepted'])
  assert.deepEqual(activities.map((item) => item.state), ['pending', 'pending', 'accepted'])
  assert.equal(activities[1].title, '活动文案不要太夸张')
  assert.equal(activities[1].body, '先说清参加者能学到什么。')
  assert.equal(activities[1].sourceLabel, '来自「活动邀请文案」')
  assert.equal(activities[2].sourceLabel, '来自手动记录', 'proposal status overrides candidate state; source kind remains truthful')
  assert.equal(activities[0].body, '候选正文首行')

  const fallback = autoModel.buildLearningActivities({ candidates: [], proposals, notes: [] })
  assert.deepEqual(fallback.map((item) => [item.proposalId, item.state]), [
    ['p-pending', 'pending'],
    ['p-accepted', 'accepted'],
    ['p-rejected', 'rejected'],
  ])
  assert.equal(fallback[2].sourceLabel, '来自资料记录')
  assert.deepEqual(autoModel.buildLearningActivities(), [])
})

test('auto-model: turn usage summaries and evidence keep retrieved/assembled/carried/referenced apart', () => {
  const referencedTurn = {
    status: 'completed',
    recallOutcome: 'assembled',
    items: [
      { id: 'm1', kind: 'memory', stage: 'carried', title: '写作偏好', referenced: true },
      { id: 'k1', kind: 'knowledge', stage: 'assembled', title: '产品资料' },
    ],
    retrieved: [{ id: 'm1', kind: 'memory', title: '写作偏好' }],
  }
  assert.equal(autoModel.buildTurnUsageSummary(referencedTurn), '回答中引用了「写作偏好」')
  assert.ok(autoModel.buildTurnUsageEvidence(referencedTurn).includes('已实际提供 1 条给 AI'))
  assert.ok(autoModel.buildTurnUsageEvidence(referencedTurn).includes('回答中明确引用了 1 条'))

  const assembledOnly = {
    status: 'completed',
    recallOutcome: 'assembled',
    items: [{ id: 'm1', kind: 'memory', stage: 'assembled', title: '写作偏好' }],
  }
  assert.equal(autoModel.buildTurnUsageSummary(assembledOnly), '找到了相关记忆，但没有实际提供给 AI')
  assert.ok(autoModel.buildTurnUsageEvidence(assembledOnly).includes('没有实际提供给 AI 的证据'))
  assert.ok(autoModel.buildTurnUsageEvidence(assembledOnly).includes('回答中没有明确引用记录'))

  const referenceWithoutCarried = {
    status: 'completed',
    recallOutcome: 'empty',
    items: [{ id: 'm1', kind: 'memory', stage: 'retrieved', title: '写作偏好', referenced: true }],
  }
  assert.ok(
    autoModel.buildTurnUsageEvidence(referenceWithoutCarried).some((line) => line.includes('缺少实际提供证据，不能据此确认引用')),
  )
  assert.equal(autoModel.buildTurnUsageSummary({}), '没有找到相关记忆或资料')
  assert.deepEqual(autoModel.buildTurnUsageEvidence({ paused: true }), ['本轮已暂停：没有查找、提供或引用记忆。'])

  const now = new Date(2026, 11, 24, 9, 0, 0)
  assert.equal(autoModel.formatDayTime(new Date(2026, 11, 24, 9, 5).toISOString(), now), '今天 09:05')
  assert.equal(autoModel.formatDayTime(new Date(2026, 11, 23, 16, 20).toISOString(), now), '昨天 16:20')
  assert.equal(autoModel.formatDayTime(new Date(2026, 11, 20, 14, 32).toISOString(), now), '12月20日 14:32')
})

test('filters/forms: list filtering, search bodies, editor payloads and review notices stay compatible', () => {
  const snapshot = {
    documents: [
      { id: 'd1', title: '旧', templateKey: 'profile', status: 'active', scope: 'personal', updatedAt: '2026-12-18T10:00:00Z' },
      { id: 'd2', title: '新', templateKey: 'case', status: 'active', scope: 'workspace', updatedAt: '2026-12-19T10:00:00Z', body: '  正文   内容  ' },
      { id: 'd3', title: '归档', templateKey: 'case', status: 'archived', scope: 'project', updatedAt: '2026-12-20T10:00:00Z' },
      { id: 'd4', title: '自定义', templateKey: 'custom', status: 'active', scope: 'personal', updatedAt: '2026-12-17T10:00:00Z' },
    ],
    proposals: [
      { id: 'p1', status: 'pending', proposed: { title: '甲' } },
      { id: 'p2', status: 'accepted', proposed: { title: '乙' }, reviewedAt: '2026-12-18T00:00:00Z' },
      { id: 'p3', status: 'rejected', proposed: { title: '丙' }, updatedAt: '2026-12-19T00:00:00Z' },
      { id: 'p4', status: 'accepted', proposed: { title: '丁' } },
    ],
  }
  const sorted = filters.sortDocumentsByUpdated(snapshot)
  assert.deepEqual(sorted.map((doc) => doc.id), ['d3', 'd2', 'd1', 'd4'])
  assert.equal(snapshot.documents[0].id, 'd1', 'sorting must not mutate the snapshot array')

  const defaults = { scopeFilter: 'all', statusFilter: 'active', categoryFilter: 'all' }
  assert.deepEqual(filters.filterMemoryDocuments(sorted, defaults).map((doc) => doc.id), ['d2', 'd1', 'd4'])
  assert.deepEqual(
    filters.filterMemoryDocuments(sorted, { ...defaults, scopeFilter: 'personal' }).map((doc) => doc.id),
    ['d1', 'd4'],
  )
  assert.deepEqual(
    filters.filterMemoryDocuments(sorted, { ...defaults, categoryFilter: 'case' }).map((doc) => doc.id),
    ['d2'],
    'case filter uses the explicit case template only',
  )
  assert.deepEqual(
    filters.filterMemoryDocuments(sorted, { ...defaults, statusFilter: 'archived', categoryFilter: 'case' }).map((doc) => doc.id),
    ['d3'],
  )
  assert.deepEqual(
    filters.filterMemoryDocuments(sorted, { ...defaults, categoryFilter: 'uncategorized' }).map((doc) => doc.id),
    ['d4'],
  )

  const emptyQuery = filters.buildMemoryListItems({
    hasQuery: false,
    searchResult: null,
    filteredDocuments: [snapshot.documents[1]],
    categoryFilter: 'all',
  })
  assert.equal(emptyQuery[0].snippet, '正文 内容')
  assert.equal(emptyQuery[0].matchedIn, null)
  assert.equal(emptyQuery[0].score, null)

  const serverQuery = filters.buildMemoryListItems({
    hasQuery: true,
    searchResult: {
      items: [
        { document: { id: 's1', templateKey: 'profile' }, snippet: '命中甲', matchedIn: ['title'], score: 0.9 },
        { document: { id: 's2', templateKey: 'case' }, snippet: '命中乙', matchedIn: ['body'], score: 0.5 },
        { document: null, snippet: 'missing doc' },
      ],
    },
    filteredDocuments: [],
    categoryFilter: 'profile',
  })
  assert.deepEqual(serverQuery.map((row) => [row.doc.id, row.snippet, row.matchedIn, row.score]), [
    ['s1', '命中甲', ['title'], 0.9],
  ])

  assert.deepEqual(filters.buildMemorySearchRequest('关键', 'all', 'active'), {
    query: '关键',
    mode: 'current',
    limit: 50,
    filters: { status: 'active' },
  })
  assert.deepEqual(filters.buildMemorySearchRequest('关键', 'project', 'archived'), {
    query: '关键',
    mode: 'current',
    limit: 50,
    filters: { status: 'archived', scope: 'project' },
  })
  assert.equal(filters.memoryFiltersActive(defaults), false)
  assert.equal(filters.memoryFiltersActive({ ...defaults, scopeFilter: 'project' }), true)
  assert.equal(filters.memoryFiltersActive({ ...defaults, statusFilter: 'all' }), true)
  assert.equal(filters.memoryFiltersActive({ ...defaults, categoryFilter: 'case' }), true)

  assert.equal(filters.templateNameOf([{ key: 'profile', name: '本人档案' }], 'profile'), '本人档案')
  assert.equal(filters.templateNameOf([], 'profile'), 'profile')

  assert.deepEqual(filters.selectPendingProposals(snapshot).map((p) => p.id), ['p1'])
  assert.deepEqual(filters.selectReviewedProposals(snapshot).map((p) => p.id), ['p3', 'p2', 'p4'])
  assert.deepEqual(filters.selectPendingProposals(null), [])
  assert.deepEqual(filters.selectReviewedProposals(null), [])

  assert.deepEqual(filters.buildEditorCreateState([]), {
    mode: 'create',
    type: 'blank',
    title: '',
    body: '',
    scope: 'personal',
    projectId: '',
    privacy: 'internal',
    tags: '',
    revisionNote: '',
  })
  assert.equal(filters.buildEditorCreateState([{ key: 'custom' }]).type, 'custom')
  assert.equal(
    filters.buildEditorCreateState([{ key: 'blank' }, { key: 'preference' }]).type,
    'preference',
    'create still prefers the preference template when present',
  )
  assert.deepEqual(
    filters.buildEditorEditState({
      id: 'd1',
      revision: 3,
      hash: 'h3',
      type: 'profile',
      title: '标题',
      body: '正文',
      scope: 'project',
      projectId: 'pj',
      privacy: 'private',
      tags: ['a', 'b'],
    }),
    {
      mode: 'edit',
      id: 'd1',
      expectedRevision: 3,
      expectedHash: 'h3',
      type: 'profile',
      title: '标题',
      body: '正文',
      scope: 'project',
      projectId: 'pj',
      privacy: 'private',
      tags: 'a, b',
      revisionNote: '',
    },
  )
  assert.equal(filters.buildEditorEditState({ id: 'x', revision: 1 }).title, '')
  assert.equal(filters.buildEditorEditState({ id: 'x', revision: 1 }).tags, '')

  const createEditor = {
    mode: 'create',
    type: 'preference',
    title: '  标题  ',
    body: '  保留原样正文  ',
    scope: 'project',
    projectId: '  pj-1  ',
    privacy: 'internal',
    tags: ' a , b，c\nd ,, ',
    revisionNote: '  说明  ',
  }
  assert.equal(filters.validateEditorState(createEditor), null)
  assert.deepEqual(filters.buildDocumentSavePayload(createEditor), {
    title: '标题',
    body: '  保留原样正文  ',
    scope: 'project',
    projectId: 'pj-1',
    privacy: 'internal',
    tags: ['a', 'b', 'c', 'd'],
    revisionNote: '说明',
    type: 'preference',
  })
  assert.equal(filters.validateEditorState({ ...createEditor, title: '   ' }), '请填写标题。')
  assert.equal(
    filters.validateEditorState({ ...createEditor, projectId: '   ' }),
    '项目范围必须填写项目 ID（projectId）。',
  )
  assert.equal(filters.validateEditorState({ ...createEditor, scope: 'personal', projectId: '  ' }), null)
  assert.equal(filters.buildDocumentSavePayload({ ...createEditor, scope: 'personal' }).projectId, null)

  const editEditor = {
    ...createEditor,
    mode: 'edit',
    id: 'd1',
    expectedRevision: 2,
    expectedHash: 'h2',
  }
  const editPayload = filters.buildDocumentSavePayload(editEditor)
  assert.equal(editPayload.id, 'd1')
  assert.equal(editPayload.expectedRevision, 2)
  assert.equal(editPayload.expectedHash, 'h2')
  assert.equal('type' in editPayload, false)

  assert.equal(filters.describeDocumentSaveNotice({ changed: true, created: true, document: { title: '甲', revision: 1 } }, '回退'), '已新建记忆「甲」V1')
  assert.equal(filters.describeDocumentSaveNotice({ changed: true, created: false, document: { title: '甲', revision: 4 } }, '回退'), '已保存「甲」为 V4')
  assert.equal(filters.describeDocumentSaveNotice({ changed: false }, '甲'), '内容没有变化，未生成新版本。')

  assert.deepEqual(filters.buildProposalReviewBody('p1', 'accept'), { proposalId: 'p1', decision: 'accept' })
  assert.deepEqual(filters.buildProposalReviewBody('p1', 'accept', 'keep_both'), {
    proposalId: 'p1',
    decision: 'accept',
    resolution: 'keep_both',
  })
  assert.deepEqual(filters.describeProposalReviewResult('p1', '提议', { outcome: 'conflict' }), {
    conflictId: 'p1',
    notice: '目标记忆已有新版本：请选择“保留双方（另存新记忆）”或“覆盖当前目标”。',
  })
  assert.deepEqual(
    filters.describeProposalReviewResult('p1', '提议', { outcome: 'accepted', document: { title: '正式', revision: 5 } }),
    { conflictId: null, notice: '已接受提案，写入正式记忆「正式」V5。' },
  )
  assert.deepEqual(filters.describeProposalReviewResult('p1', '提议', { outcome: 'accepted' }), {
    conflictId: null,
    notice: '已接受提案，写入正式记忆「提议」V?。',
  })
  assert.equal(filters.describeProposalReviewResult('p1', '提议', { outcome: 'rejected' }).notice, '已拒绝该提案，正式记忆未被修改。')
  assert.equal(filters.describeProposalReviewResult('p1', '提议', {}).notice, '提案已处理。')
})

test('activity model: honest per-activity rows, status mappings and navigation actions', () => {
  const intents = []
  const openMain = (intent) => intents.push(intent)

  const loadingRows = activityModel.buildMemoryActivityItems(baseState({ phase: 'loading' }), openMain)
  assert.equal(loadingRows.length, 1)
  assert.equal(loadingRows[0].status, 'waiting')
  assert.equal(loadingRows[0].text, '正在读取会话记忆…')

  const errorRows = activityModel.buildMemoryActivityItems(baseState({ phase: 'error', error: '网络不可用' }), openMain)
  assert.equal(errorRows[0].status, 'failed')
  assert.ok(errorRows[0].details.description[0].includes('网络不可用'))

  const lockedRows = activityModel.buildMemoryActivityItems(
    baseState({ phase: 'unconfigured', meta: { configured: false, rootLocked: true, rootSource: 'config' } }),
    openMain,
  )
  assert.equal(lockedRows[0].action, undefined, 'Host-locked unconfigured rows expose no goto action')
  const unlockedRows = activityModel.buildMemoryActivityItems(
    baseState({ phase: 'unconfigured', meta: { configured: false, rootLocked: false } }),
    openMain,
  )
  assert.equal(unlockedRows[0].action.kind, 'goto')
  unlockedRows[0].action.onClick()
  assert.deepEqual(intents, [{ kind: 'setup' }])

  const readyState = baseState({
    auto: SAMPLE_AUTO,
    binding: SAMPLE_BINDING,
    pendingCount: 1,
    traces: SAMPLE_TRACES,
    traceTotal: 3,
  })
  const rows = activityModel.buildMemoryActivityItems(readyState, openMain)
  assert.deepEqual(rows.map((row) => row.id), [
    'auto',
    'aggregate',
    'scope',
    'pending',
    'notes',
    'receipts',
    'sources',
    'legacy',
  ])
  const byId = Object.fromEntries(rows.map((row) => [row.id, row]))
  assert.equal(byId.auto.status, 'done')
  assert.equal(byId.auto.time, '已开启')
  assert.equal(byId.aggregate.status, 'inactive')
  assert.equal(byId.aggregate.time, '未开启')
  assert.ok(byId.aggregate.details.description.some((line) => line.includes('全局“允许归集”默认关闭')))
  assert.equal(byId.scope.status, 'done')
  assert.equal(byId.scope.time, '已绑定')
  assert.ok(byId.scope.details.description[0].includes('persona=p1'))
  assert.equal(byId.pending.status, 'attention')
  assert.equal(byId.pending.time, '1 条')
  assert.equal(byId.notes.status, 'attention')
  assert.equal(byId.receipts.status, 'attention', 'a delivered receipt missing attachments counts as failed')
  assert.equal(byId.sources.status, 'attention')
  assert.equal(byId.sources.time, '2 条', 'Host review sources merge flagged turn knowledge items')
  assert.equal(byId.legacy.status, 'done')
  assert.equal(byId.legacy.time, '3 条')

  byId.pending.action.onClick()
  assert.deepEqual(intents.at(-1), { kind: 'pending' })

  const pausedState = baseState({ auto: { ...SAMPLE_AUTO, paused: true } })
  const pausedRows = activityModel.buildMemoryActivityItems(pausedState, openMain)
  assert.equal(pausedRows[0].status, 'canceled')
  assert.equal(pausedRows[0].time, '已暂停')
  assert.ok(pausedRows[0].details.description[1].includes('本次已暂停'))

  const recallOff = activityModel.buildMemoryActivityItems(
    baseState({ auto: { ...SAMPLE_AUTO, settings: { ...SAMPLE_AUTO.settings, autoRecall: false } } }),
    openMain,
  )
  assert.equal(recallOff[0].status, 'inactive')
  assert.equal(recallOff[0].time, '已关闭')

  const offline = activityModel.buildMemoryActivityItems(
    baseState({ auto: { ...SAMPLE_AUTO, nativeTurnInjection: false } }),
    openMain,
  )
  assert.equal(offline[0].status, 'attention')
  assert.equal(offline[0].time, '未生效')

  const noAuto = activityModel.buildMemoryActivityItems(baseState({ auto: null, autoError: '读取失败' }), openMain)
  assert.equal(noAuto[0].status, 'failed')
  assert.equal(noAuto[0].time, '状态未知')
  assert.ok(noAuto[0].details.description.some((line) => line.includes('读取提示：读取失败')))

  const unbindable = activityModel.buildMemoryActivityItems(
    baseState({ auto: SAMPLE_AUTO, bindingUnavailable: true, snapshotError: '快照失败' }),
    openMain,
  )
  const unbindableScope = unbindable.find((row) => row.id === 'scope')
  assert.equal(unbindableScope.status, 'attention')
  assert.equal(unbindableScope.time, '不可绑定')
  const failedPending = unbindable.find((row) => row.id === 'pending')
  assert.equal(failedPending.status, 'failed')
  assert.equal(failedPending.time, '读取失败')
  assert.equal(failedPending.action.kind, 'expand')

  const recallRows = activityModel.buildRecallActivityItems(readyState)
  assert.equal(recallRows.length, 2)
  assert.equal(recallRows[0].id, 'recall-0')
  assert.equal(recallRows[0].status, 'done')
  assert.equal(recallRows[0].text, '偏好')
  assert.equal(recallRows[0].time, '已携带')
  assert.ok(recallRows[0].details.statusText.includes('回答已引用'))
  assert.ok(recallRows[0].details.description.includes('记忆 · 12 字符'))
  assert.ok(recallRows[0].details.description.includes('memory/pref.md'))
  assert.ok(recallRows[0].details.description.includes('本轮召回：已组装'))
  assert.equal(recallRows[1].status, 'attention', 'needsReview knowledge item needs attention')
  assert.ok(recallRows[1].details.statusText.includes('已组装'))
  assert.ok(recallRows[1].details.statusText.includes('待复核'))
  assert.deepEqual(activityModel.buildRecallActivityItems(baseState()), [])

  const runRows = activityModel.buildRunActivityItems(readyState)
  assert.deepEqual(runRows.map((row) => row.id), ['turn-k3', 'turn-k2'])
  assert.equal(runRows[0].status, 'done')
  assert.equal(runRows[0].text, '第 3 轮 · 已完成')
  assert.equal(runRows[0].time, Date.parse('2026-12-19T10:00:00Z'))
  assert.equal(runRows[0].details.title, '第 3 轮 · 原生自动记忆')
  assert.ok(
    runRows[0].details.description.includes(
      '检索命中 4 · 已组装 2 · 已实际携带 1 · 回答引用 1',
    ),
  )
  assert.ok(runRows[0].details.description.includes('结束原因：正常完成'))
  assert.ok(runRows[0].details.description.includes('知识库归集：未请求归集'))
  assert.equal(runRows[1].status, 'inactive')
  assert.equal(runRows[1].text, '第 2 轮 · 已跳过')

  assert.equal(autoModel.turnStatusLabel({ paused: true }), '已暂停')
  assert.equal(autoModel.turnStatusLabel({ recallOutcome: 'degraded' }), '降级')
  assert.equal(autoModel.turnStatusLabel({ status: 'weird' }), 'weird')
  assert.equal(autoModel.turnStatusLabel({}), '自动记忆')
  assert.equal(autoModel.turnActivityStatus({ recallOutcome: 'paused' }), 'canceled')
  assert.equal(autoModel.turnActivityStatus({ status: 'claimed' }), 'running')
  assert.equal(autoModel.turnActivityStatus({ status: 'failed' }), 'failed')
  assert.equal(autoModel.turnActivityStatus({ status: 'completed', recallOutcome: 'empty' }), 'done')
  assert.equal(autoModel.stageShortLabel('carried'), '已携带')
  assert.equal(autoModel.stageShortLabel('assembled'), '已组装')
  assert.equal(autoModel.stageShortLabel('retrieved'), '已检索')
  assert.equal(autoModel.stageShortLabel('other'), '—')
})

test('SSR: read-only detail views render real state, limits and honesty labels', () => {
  const onlineAuto = { ...SAMPLE_AUTO }
  const waiting = render(detailViews.AutoMemoryDetailView, { state: baseState({ phase: 'loading', auto: null }) })
  assert.ok(waiting.includes('data-nwm-side="auto-error"'))
  assert.ok(waiting.includes('正在等待原生自动记忆状态…'))

  const errored = render(detailViews.AutoMemoryDetailView, {
    state: baseState({ phase: 'error', error: '元数据读取失败' }),
  })
  assert.ok(errored.includes('无法读取记忆状态：元数据读取失败'))
  assert.ok(errored.includes('data-nwm-side-action="refresh"'))

  const online = render(detailViews.AutoMemoryDetailView, { state: baseState({ auto: onlineAuto }) })
  assert.ok(online.includes('data-nwm-side="native-chain"'))
  assert.ok(online.includes('data-nwm-native="online"'))
  assert.ok(online.includes('原生每轮注入 · 在线'))
  assert.ok(online.includes('自动召回 · 开启'))
  assert.equal(online.includes('本次已暂停'), false)

  const paused = render(detailViews.AutoMemoryDetailView, {
    state: baseState({ auto: { ...onlineAuto, paused: true } }),
  })
  assert.ok(paused.includes('data-nwm-side="paused"'))
  assert.ok(paused.includes('本次已暂停'))
  assert.ok(paused.includes('整轮结束后自动恢复开启，不删除历史'))

  const stale = render(detailViews.AutoMemoryDetailView, {
    state: baseState({ auto: onlineAuto, autoError: '超时' }),
  })
  assert.ok(stale.includes('data-nwm-side-error="auto"'))
  assert.ok(stale.includes('（当前显示上次成功读取的数据）'))
  assert.ok(stale.includes('data-nwm-side-action="refresh-auto"'))

  const sixNotes = Array.from({ length: 6 }, (_, index) => ({
    id: `note-${index}`,
    state: index === 5 ? 'needsReview' : 'active',
    needsReview: index === 5,
    createdAt: `2026-12-${String(10 + index).padStart(2, '0')}T10:00:00Z`,
    expiresAt: '2026-12-30T10:00:00Z',
    goal: `目标${index}`,
    result: `结果${index}`,
    unfinished: index === 5 ? ['未完成1', '未完成2'] : [],
    sources: [{ title: '来源1' }, { rel: 's/2.md' }, { id: 's3' }, { title: '来源4' }, { title: '来源5' }],
  }))
  const notesHtml = render(detailViews.NotesDetailView, { state: baseState({ auto: { ...onlineAuto, notes: sixNotes } }) })
  assert.equal((notesHtml.match(/data-nwm-note-id=/g) || []).length, 5, 'only the latest five notes are shown')
  assert.ok(notesHtml.indexOf('data-nwm-note-id="note-5"') < notesHtml.indexOf('data-nwm-note-id="note-4"'))
  assert.ok(notesHtml.includes('仅显示最近 5 条，共 6 条。'))
  assert.ok(notesHtml.includes('目标5'))
  assert.ok(notesHtml.includes('结果5'))
  assert.ok(notesHtml.includes('待复核'))
  assert.equal(notesHtml.includes('需人工复核'), false, 'a needsReview state is not labelled twice')
  assert.ok(notesHtml.includes('未完成1；未完成2'))
  assert.ok(notesHtml.includes('等 5 项'))
  assert.ok(notesHtml.includes('来源已失效（陈旧）') === false, 'no state label is invented for active notes')
  const flaggedActive = render(detailViews.NotesDetailView, {
    state: baseState({
      auto: { ...onlineAuto, notes: [{ id: 'flagged', state: 'active', needsReview: true, createdAt: '2026-12-19T10:00:00Z', goal: 'g', result: 'r', unfinished: [] }] },
    }),
  })
  assert.ok(flaggedActive.includes('生效中'))
  assert.ok(flaggedActive.includes('需人工复核'))

  const noNotes = render(detailViews.NotesDetailView, { state: baseState({ auto: { ...onlineAuto, notes: [] } }) })
  assert.ok(noNotes.includes('暂无规则短摘记'))

  const receiptsHtml = render(detailViews.ReceiptsDetailView, { state: baseState({ auto: { ...onlineAuto, receipts: SAMPLE_AUTO.receipts } }) })
  assert.ok(receiptsHtml.includes('data-nwm-receipt-id="r1"'))
  assert.ok(receiptsHtml.includes('data-nwm-receipt-status="delivered"'))
  assert.ok(receiptsHtml.includes('data-nwm-receipt-raw-status="delivered"'))
  assert.ok(receiptsHtml.includes('data-nwm-receipt-attachments="2"'))
  assert.ok(receiptsHtml.includes('真实附件 2 个：a.png、b.png'))
  assert.ok(receiptsHtml.includes('data-nwm-receipt-id="r2"'))
  assert.ok(receiptsHtml.includes('data-nwm-receipt-status="failed"'))
  assert.ok(receiptsHtml.includes('成功回执缺少真实附件引用，不算交付'))
  assert.ok(receiptsHtml.includes('工具未返回可交付结果（未提供失败原因）') === false)
  const failedNoReason = render(detailViews.ReceiptsDetailView, {
    state: baseState({ auto: { ...onlineAuto, receipts: [{ id: 'r3', status: 'failed', attachments: [], createdAt: '2026-12-19T10:00:00Z' }] } }),
  })
  assert.ok(failedNoReason.includes('工具未返回可交付结果（未提供失败原因）'))

  const scopeHtml = render(detailViews.ScopeDetailView, { state: baseState({ binding: SAMPLE_BINDING }) })
  assert.ok(scopeHtml.includes('data-nwm-binding-scope=""'))
  assert.ok(scopeHtml.includes('data-nwm-binding-rev="2"'))
  assert.ok(scopeHtml.includes('persona=p1 · product=prod · channel=c · project=pj'))
  assert.ok(scopeHtml.includes('只读'))
  const scopeError = render(detailViews.ScopeDetailView, { state: baseState({ bindingError: '读取失败' }) })
  assert.ok(scopeError.includes('data-nwm-side-error="binding"'))
  assert.ok(scopeError.includes('读取会话绑定失败：读取失败'))
  const unbindable = render(detailViews.ScopeDetailView, { state: baseState({ bindingUnavailable: true }) })
  assert.ok(unbindable.includes('data-nwm-side="unbindable"'))
  assert.ok(unbindable.includes('不可绑定'))
  const noBinding = render(detailViews.ScopeDetailView, { state: baseState() })
  assert.ok(noBinding.includes('尚无绑定记录（通用范围）'))

  const legacyHtml = render(detailViews.LegacyDetailView, {
    state: baseState({ traces: SAMPLE_TRACES, traceTotal: 4 }),
  })
  assert.ok(legacyHtml.includes('data-nwm-side="legacy-trace"'))
  assert.ok(legacyHtml.includes('data-nwm-trace-id="t1"'))
  assert.ok(legacyHtml.includes('data-nwm-provided-count=""'))
  assert.ok(legacyHtml.includes('共 4 条历史记录'))
  assert.ok(legacyHtml.includes('依据：相关'))
  const legacyEmpty = render(detailViews.LegacyDetailView, { state: baseState() })
  assert.ok(legacyEmpty.includes('data-nwm-side="trace-empty"'))
  const legacyError = render(detailViews.LegacyDetailView, { state: baseState({ traceError: '读取失败' }) })
  assert.ok(legacyError.includes('data-nwm-side-error="trace"'))
  assert.ok(legacyError.includes('读取历史召回记录失败：读取失败'))
  const legacyUnbindable = render(detailViews.LegacyDetailView, { state: baseState({ bindingUnavailable: true }) })
  assert.ok(legacyUnbindable.includes('会话 ID 格式不受支持'))

  const pendingHtml = render(detailViews.PendingDetailView, {
    state: baseState({ pendingCount: 3 }),
    sessionId: 'session-1',
    openMain: () => {},
  })
  assert.ok(pendingHtml.includes('data-nwm-pending-count=""'))
  assert.ok(pendingHtml.includes('data-nwm-side-action="pending"'))
  assert.ok(pendingHtml.includes('当前会话 ID：session-1'))
  const pendingNoAction = render(detailViews.PendingDetailView, { state: baseState({ pendingCount: 3, snapshotError: '快照失败' }) })
  assert.ok(pendingNoAction.includes('data-nwm-side-error="pending"'))
  assert.ok(pendingNoAction.includes('读取待审提案失败：快照失败'))
  assert.equal(pendingNoAction.includes('data-nwm-side-action="pending"'), false)

  const recallHtml = render(detailViews.RecallActivityContentView, {
    state: baseState({ auto: SAMPLE_AUTO }),
    itemId: 'recall-1',
  })
  assert.ok(recallHtml.includes('data-nwm-side="recall-item"'))
  assert.ok(recallHtml.includes('产品资料'))
  assert.ok(recallHtml.includes('知识库'))
  assert.ok(recallHtml.includes('待复核'))
  assert.ok(recallHtml.includes('34 字符'))
  assert.ok(recallHtml.includes('k1'))
  assert.ok(recallHtml.includes('来自第 3 轮原生自动记忆'))
  assert.equal(render(detailViews.RecallActivityContentView, { state: baseState({ auto: SAMPLE_AUTO }), itemId: 'recall-x' }), '')
  assert.equal(render(detailViews.RecallActivityContentView, { state: baseState(), itemId: 'recall-0' }), '')

  const turnItems = render(autoViews.AutoTurnItems, { turn: SAMPLE_AUTO.turns[0], emptyHint: '没有条目' })
  assert.ok(turnItems.includes('data-nwm-auto-item="memory"'))
  assert.ok(turnItems.includes('data-nwm-item-stage-label=""'))
  assert.ok(turnItems.includes('已实际携带'))
  assert.ok(turnItems.includes('回答已引用'))
  assert.ok(turnItems.includes('data-nwm-item-chars="12"'))
  assert.ok(turnItems.includes('memory/pref.md'))
  assert.ok(turnItems.includes('data-nwm-auto-item="knowledge"'))
  assert.ok(turnItems.includes('来源已失效') === false)
  assert.ok(turnItems.includes('待复核'))
  const turnItemsEmpty = render(autoViews.AutoTurnItems, { turn: { items: [] }, emptyHint: '本轮没有条目' })
  assert.ok(turnItemsEmpty.includes('本轮没有条目'))
  assert.ok(turnItemsEmpty.includes('nwm-auto-empty-line'))

  for (const [outcome, copy] of [
    ['paused', '本轮已暂停（本次不用）'],
    ['skipped', '本轮已跳过自动记忆'],
    ['disabled', '本轮自动召回已关闭（长期设置 autoRecall=false）。'],
    ['degraded', '本轮自动记忆降级'],
    ['empty', '本轮检索无命中'],
  ]) {
    const html = render(autoViews.AutoOutcomeNote, { turn: { recallOutcome: outcome } })
    assert.ok(html.includes(copy), `outcome ${outcome} copy`)
    assert.ok(html.includes(`data-nwm-outcome-reason="${outcome}"`))
  }
  assert.equal(render(autoViews.AutoOutcomeNote, { turn: { recallOutcome: 'assembled' } }), '')

  const aggregateHtml = render(autoViews.AutoAggregateLine, {
    aggregate: { state: 'not_available', reason: 'auto_aggregate_off', rel: 'kb/03/inbox.md' },
    compact: false,
  })
  assert.ok(aggregateHtml.includes('data-nwm-aggregate-state="not_available"'))
  assert.ok(aggregateHtml.includes('不可归集'))
  assert.ok(aggregateHtml.includes('data-nwm-aggregate-reason="auto_aggregate_off"'))
  assert.ok(aggregateHtml.includes('data-nwm-aggregate-rel="kb/03/inbox.md"'))
  assert.ok(aggregateHtml.includes('全局归集开关关闭（默认关闭）'))
  const aggregateCompact = render(autoViews.AutoAggregateLine, {
    aggregate: { state: 'unknown_state', rel: 'kb/03/inbox.md' },
  })
  assert.ok(aggregateCompact.includes('unknown_state'))
  assert.equal(aggregateCompact.includes('data-nwm-aggregate-rel'), false)
  assert.ok(render(autoViews.AutoAggregateLine, { aggregate: null }).includes('尚无归集记录'))
})

test('SSR: setup view keeps Host-locked read-only semantics and shared controls', () => {
  const configured = render(setupView.SetupView, {
    meta: { configured: true, dataRoot: 'D:\\workbench\\space-data', rootSource: 'settings', rootLocked: false, settingsEditable: true },
  })
  assert.ok(configured.includes('data-nwm-setup=""'))
  assert.ok(configured.includes('更改记忆数据根'))
  assert.ok(configured.includes('data-nwm-field="data-root"'))
  assert.ok(configured.includes('data-stub-value="D:\\workbench\\space-data"'))
  assert.ok(configured.includes('data-nwm-action="save-config"'))
  assert.ok(configured.includes('保存并连接'))
  assert.ok(configured.includes('不会复制或删除已有数据'))

  const locked = render(setupView.SetupView, {
    meta: { configured: true, dataRoot: 'D:\\locked', rootSource: 'env:WORKBENCH_MEMORY_DATA_ROOT', rootLocked: true },
    locked: true,
  })
  assert.ok(locked.includes('data-nwm-root-locked=""'))
  assert.ok(locked.includes('记忆数据根由 Host 锁定'))
  assert.ok(locked.includes('环境变量 · WORKBENCH_MEMORY_DATA_ROOT'))
  assert.ok(locked.includes('已连接（只读展示）'))
  assert.equal(locked.includes('data-nwm-action="save-config"'), false, 'locked root cannot be edited from the panel')

  const unavailable = render(setupView.SetupView, {
    meta: { configured: false, settingsStoreAvailable: false },
  })
  assert.ok(unavailable.includes('data-nwm-store-unavailable=""'))
  assert.ok(unavailable.includes('NO996_MEMORY_SETTINGS_DIR'))
  assert.ok(unavailable.includes('data-stub-disabled=""'))
  const rootError = render(setupView.SetupView, {
    meta: { configured: false, rootError: 'DATA_ROOT_INSIDE_MYBRAIN' },
  })
  assert.ok(rootError.includes('data-nwm-root-error="DATA_ROOT_INSIDE_MYBRAIN"'))
  assert.ok(rootError.includes('数据根不能位于 MyBrain 投影目录内'))
  const failed = render(setupView.SetupView, {
    meta: { configured: false },
    error: '保存失败（权限）',
  })
  assert.ok(failed.includes('data-nwm-config-error=""'))
  assert.ok(failed.includes('保存失败（权限）'))

  const busy = render(setupView.SetupView, {
    meta: { configured: false, dataRoot: 'D:\\x' },
    busy: true,
  })
  assert.ok(busy.includes('保存并连接中…'))
  assert.ok(busy.includes('data-stub-disabled=""'))

  const cancelClicks = []
  const withCancel = render(setupView.SetupView, {
    meta: { configured: true, dataRoot: 'D:\\x' },
    onCancel: () => cancelClicks.push('cancel'),
  })
  assert.ok(withCancel.includes('取消'))
  assert.ok(withCancel.includes('保存并连接'))
})

test('SSR + apply behavior: MemoryPanel root, slot registrations and session store read through official routes', async () => {
  const registrations = []
  const activities = []
  const effects = []
  const selected = []
  const ctx = {
    effect(fn, label) {
      effects.push({ label, cleanup: fn() })
      return () => {}
    },
    slots: {
      inject(name, cb) {
        return cb()
      },
      register(meta, component) {
        registrations.push({ meta, component })
        return () => {}
      },
    },
    layout: {
      selectPanel(key) {
        selected.push(key)
      },
    },
    inject(services, cb) {
      assert.deepEqual(services, ['sessionPanelActivities'])
      const scope = {
        effect(fn) {
          return fn()
        },
        sessionPanelActivities: {
          register(meta) {
            activities.push(meta)
            return () => {}
          },
        },
      }
      cb(scope)
    },
  }

  clientEntry.apply(ctx)

  const main = registrations.find((r) => r.meta.name === 'main')
  assert.ok(main && main.meta.key === 'no996.workbench-memory')
  assert.equal(typeof main.component, 'function')
  const sidebar = registrations.find((r) => r.meta.name === 'sidebar.panellist')
  assert.ok(sidebar)
  assert.equal(sidebar.meta.id, 'no996.workbench-memory')
  assert.equal(sidebar.meta.order, 40)
  assert.equal(sidebar.meta.label(), '记忆')
  assert.equal(typeof sidebar.component, 'function', 'sidebar icon component registered')

  assert.deepEqual(activities.map((a) => [a.id, a.order, a.title(), a.showOnIsland]), [
    ['no996.memory.summary', 140, '记忆', false],
    ['memory-recall', 150, '召回', false],
    ['memory-run', 160, '运行', false],
  ])
  for (const activity of activities) assert.equal(typeof activity.observe, 'function')

  const actionsSlot = registrations.find((r) => r.meta.name === 'conversation.session.panel.activity.item.actions')
  assert.ok(actionsSlot && actionsSlot.meta.key === 'no996.memory.summary')
  const contentSlots = registrations.filter((r) => r.meta.name === 'conversation.session.panel.activity.item.content')
  assert.deepEqual(contentSlots.map((r) => r.meta.key), ['no996.memory.summary', 'memory-recall', 'memory-run'])
  for (const content of contentSlots) assert.equal(typeof content.meta.inject, 'function')
  const inputToggle = registrations.find((r) => r.meta.name === 'conversation.input.right')
  assert.ok(inputToggle)
  assert.equal(inputToggle.meta.id, 'no996.memory.toggle')
  assert.equal(inputToggle.meta.order, 80)
  assert.equal(typeof inputToggle.component, 'function')

  const forbidden = ['conversation.chat.aside', 'sidebar.workspaces', 'sidebar.session.action', 'sidebar.workspaces.session.row.action', 'conversation.session.panel.section']
  for (const name of forbidden) {
    assert.equal(registrations.some((r) => r.meta.name === name), false, `must not register ${name}`)
  }
  const storeEffect = effects.find((e) => e.label === 'workbench-memory: session store')
  assert.ok(storeEffect && typeof storeEffect.cleanup === 'function')

  // SSR of the registered main panel: loading chrome owns the single root hook.
  const panelHtml = render(main.component)
  assert.ok(panelHtml.includes('data-workbench-memory-panel=""'))
  assert.ok(panelHtml.includes('<span>记忆</span>'))
  assert.ok(panelHtml.includes('id="nwm-panel-overview"'))
  assert.ok(panelHtml.includes('data-nwm-panel="overview"'))
  assert.ok(panelHtml.includes('data-nwm-overview-loading=""'))
  assert.equal(panelHtml.includes('nwm-footer'), false)

  // Fake fetch for the session-scoped read path only.
  const calls = []
  const payloads = {
    '/api/workbench-memory/meta': { configured: true, rootSource: 'settings', rootLocked: false, settingsEditable: true },
    '/api/workbench-memory/auto/overview?sessionId=session-1': SAMPLE_AUTO,
    '/api/workbench-memory/auto/overview?sessionId=session-9': { ...SAMPLE_AUTO, sources: [], turns: [], notes: [], receipts: [] },
    '/api/workbench-memory/brain/snapshot': { proposals: [{ id: 'p1', status: 'pending' }, { id: 'p2', status: 'accepted' }] },
    '/api/workbench-memory/engine/binding/get': { binding: SAMPLE_BINDING },
    '/api/workbench-memory/engine/traces': { traces: SAMPLE_TRACES, total: 1 },
  }
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init = {}) => {
    calls.push([String(url), init.method || 'GET'])
    const payload = payloads[String(url)]
    if (!payload) {
      return { ok: false, status: 404, text: async () => JSON.stringify({ error: { code: 'NOT_FOUND' } }) }
    }
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) }
  }
  try {
    const summary = activities.find((a) => a.id === 'no996.memory.summary')
    const observer = summary.observe('session-1')
    const snapshots = []
    const unsubscribe = observer.subscribe(() => snapshots.push(observer.getSnapshot()))
    const waitFor = async (predicate, attempts = 80) => {
      for (let i = 0; i < attempts; i += 1) {
        if (predicate(observer.getSnapshot())) return true
        await new Promise((resolveWait) => setTimeout(resolveWait, 10))
      }
      return predicate(observer.getSnapshot())
    }
    const ready = await waitFor((items) =>
      items.some((item) => item.id === 'auto' && item.status === 'done') &&
      items.some((item) => item.id === 'scope' && item.time === '已绑定') &&
      items.some((item) => item.id === 'legacy' && item.time === '1 条'),
    )
    assert.equal(ready, true, 'session store reaches ready rows through the faked read routes')
    assert.ok(snapshots.length > 0, 'subscribers are notified when the store updates')
    const snapshot = observer.getSnapshot()
    const rowById = Object.fromEntries(snapshot.map((item) => [item.id, item]))
    assert.equal(rowById.auto.text, '自动记忆')
    assert.equal(rowById.aggregate.time, '未开启')
    assert.equal(rowById.scope.time, '已绑定')
    assert.equal(rowById.pending.time, '1 条')
    assert.equal(rowById.notes.text, '规则短摘记')
    assert.equal(rowById.notes.status, 'attention')
    assert.equal(rowById.receipts.status, 'attention')
    assert.equal(rowById.sources.text, '知识源待复核')
    assert.equal(rowById.sources.time, '2 条')
    assert.equal(rowById.legacy.time, '1 条')

    // Pending row navigates the official layout panel with the published intent.
    rowById.pending.action.onClick()
    assert.deepEqual(selected, ['no996.workbench-memory'])

    assert.ok(calls.some(([url, method]) => url === '/api/workbench-memory/meta' && method === 'GET'))
    assert.ok(calls.some(([url]) => url === '/api/workbench-memory/auto/overview?sessionId=session-1'))
    assert.ok(calls.some(([url, method]) => url === '/api/workbench-memory/brain/snapshot' && method === 'POST'))
    assert.ok(calls.some(([url, method]) => url === '/api/workbench-memory/engine/binding/get' && method === 'POST'))
    assert.ok(calls.some(([url, method]) => url === '/api/workbench-memory/engine/traces' && method === 'POST'))
    for (const [url] of calls) {
      assert.equal(/document\/save|\/config|\/auto\/pause|\/auto\/aggregate|\/auto\/restore/.test(url), false, 'read path never writes')
    }

    unsubscribe()
    const afterUnsubscribe = observer.getSnapshot()
    assert.equal(afterUnsubscribe.find((item) => item.id === 'auto').status, 'waiting')
    assert.ok(afterUnsubscribe.find((item) => item.id === 'auto').text.includes('正在读取'))
  } finally {
    globalThis.fetch = originalFetch
    storeEffect.cleanup()
  }
})

test('source split: index delegates to memory modules and keeps existing source contracts', async () => {
  const indexSource = read(`${CLIENT_DIR}/index.tsx`)
  for (const imported of [
    './memory/labels',
    './memory/auto-model',
    './memory/filters',
    './memory/activity-model',
    './memory/auto-views',
    './memory/activity-detail-views',
    './memory/primitives',
    './memory/setup-view',
    './memory/types',
    './transport',
    './memory/glyphs',
    './memory/panel-views',
    './memory/session-store',
    './memory/activity-views',
    './memory/input-toggle',
    './memory/memories-view',
    './memory/proposals-view',
    './memory/developer-traces-view',
    './memory/user-traces-view',
    './memory/settings-view',
    './memory/editor-sheet',
  ]) {
    assert.ok(indexSource.includes(imported), `index imports ${imported}`)
  }
  for (const moved of [
    'const AUTO_REASON_LABEL',
    'const ROOT_ERROR_MESSAGE',
    'function autoReasonLabel',
    'function autoStageCounts',
    'function collectReviewSources',
    'function formatTime',
    'function truncate',
    'function autoFormFromSettings',
    'function parseTimestampMs',
    'function sortedAutoNotes',
    'function memoryAutoItem',
    'function buildMemoryActivityItems',
    'function buildRecallActivityItems',
    'function buildRunActivityItems',
    'function AutoTurnItems',
    'function AutoOutcomeNote',
    'function AutoAggregateLine',
    'function Badge',
    'function EmptyBlock',
    'function MemoryGlyph',
    'function SetupView',
    'function NotesDetailView',
    'function ReceiptsDetailView',
    'function AutoMemoryDetailView',
    'function ScopeDetailView',
    'function LegacyDetailView',
    'function PendingDetailView',
    'function RecallActivityContentView',
  ]) {
    assert.equal(indexSource.includes(moved), false, `index.tsx no longer declares ${moved}`)
  }

  // Entry glue remains composition / registration; moved views own their markup.
  for (const retained of [
    "PageShell",
    "PageHeader",
    "PageBody",
    "observe: (sessionId: string) => memoryActivityObservable(activity.id, sessionId, openMain)",
  ]) {
    assert.ok(indexSource.includes(retained), `index.tsx keeps ${retained}`)
  }
  const sourceOf = (file) => read(`${MEMORY_DIR}/${file}`)
  const glyphsSource = sourceOf('glyphs.tsx')
  const panelViewsSource = sourceOf('panel-views.tsx')
  const storeSource = sourceOf('session-store.ts')
  const activityViewsSource = sourceOf('activity-views.tsx')
  const editorSheetSource = sourceOf('editor-sheet.tsx')
  assert.ok(glyphsSource.includes('function MemoryBrainGlyph') && glyphsSource.includes('function MemoryGearGlyph'), 'glyphs live in memory/glyphs.tsx')
  assert.ok(panelViewsSource.includes('function AutoStageChain') && panelViewsSource.includes('function ProposalDiff') && panelViewsSource.includes('function AutoSettingsFormView'), 'auto evidence / proposal views live in memory/panel-views.tsx')
  assert.ok(panelViewsSource.includes('data-nwm-stage={step.key}') && panelViewsSource.includes('data-nwm-count={step.key}'), 'stage chain hooks live in memory/panel-views.tsx')
  assert.ok(storeSource.includes('function memoryActivityObservable'), 'memory activity observable lives in memory/session-store.ts')
  assert.ok(activityViewsSource.includes('data-nwm-action="restore-source"') && activityViewsSource.includes('data-nwm-side-control="aggregate"') && activityViewsSource.includes('data-nwm-review-source'), 'native activity hooks live in memory/activity-views.tsx')
  assert.ok(editorSheetSource.includes('<SideSheet') && editorSheetSource.includes('data-nwm-action="save-document"'), 'editor SideSheet lives in memory/editor-sheet.tsx')

  const pureFiles = ['labels.ts', 'auto-model.ts', 'filters.ts', 'activity-model.ts', 'types.ts']
  for (const file of pureFiles) {
    const source = read(`${MEMORY_DIR}/${file}`)
    assert.equal(/from ['"]react['"]/.test(source), false, `${file} stays React-free`)
    assert.equal(/from ['"]react\//.test(source), false, `${file} stays React-free`)
    assert.equal(/\buse(State|Effect|Ref|Memo|Callback|SyncExternalStore)\(/.test(source), false, `${file} has no hooks`)
    assert.equal(/\bfetch\(/.test(source), false, `${file} performs no network I/O`)
    assert.equal(/\b(document|window)\./.test(source), false, `${file} touches no browser globals`)
    assert.equal(/(from|require\()\s*['"][^'"]*index/.test(source), false, `${file} must not import the entry`)
  }

  const memoryTsx = [
    'primitives.tsx',
    'auto-views.tsx',
    'setup-view.tsx',
    'activity-detail-views.tsx',
    'glyphs.tsx',
    'panel-views.tsx',
    'activity-views.tsx',
    'input-toggle.tsx',
    'memories-view.tsx',
    'proposals-view.tsx',
    'developer-traces-view.tsx',
    'user-traces-view.tsx',
    'settings-view.tsx',
    'editor-sheet.tsx',
  ]
  for (const file of memoryTsx) {
    const source = read(`${MEMORY_DIR}/${file}`)
    assert.equal(/<(select|option|input|textarea|button)(?=[\s>/])/g.test(source), false, `${file} uses shared controls`)
    assert.equal(/createElement\(\s*['"](select|option|input|textarea|button)['"]/.test(source), false, `${file} builds no native controls`)
    assert.equal(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/.test(source), false, `${file} has no raw colors`)
    assert.equal(/from ['"]\.\.\/index|from ['"]\.\/index/.test(source), false, `${file} must not import the entry`)
  }
  for (const source of [
    read(`${MEMORY_DIR}/primitives.tsx`),
    read(`${MEMORY_DIR}/setup-view.tsx`),
    read(`${MEMORY_DIR}/activity-detail-views.tsx`),
    read(`${MEMORY_DIR}/panel-views.tsx`),
    read(`${MEMORY_DIR}/activity-views.tsx`),
    read(`${MEMORY_DIR}/input-toggle.tsx`),
    read(`${MEMORY_DIR}/memories-view.tsx`),
    read(`${MEMORY_DIR}/proposals-view.tsx`),
    read(`${MEMORY_DIR}/developer-traces-view.tsx`),
    read(`${MEMORY_DIR}/user-traces-view.tsx`),
    read(`${MEMORY_DIR}/settings-view.tsx`),
    read(`${MEMORY_DIR}/editor-sheet.tsx`),
  ]) {
    assert.ok(source.includes('shared/workbench-ui/client/ui'), 'read-only views reuse shared workbench-ui controls')
  }
  assert.equal(/from ['"]react['"]/.test(read(`${MEMORY_DIR}/primitives.tsx`)) && /use(State|Effect)\(/.test(read(`${MEMORY_DIR}/primitives.tsx`)), false)

  // Fresh in-memory bundle with the plugin's real externals: moved hooks survive
  // the build even before lib/client.js is regenerated by the integrator.
  const pkg = JSON.parse(read('plugins/workbench-memory/package.json'))
  const banner = `window.__ModuleLoader__.load({ id: ${JSON.stringify(pkg.name)}, factory: (require) => {\nvar module = { exports: {} }; var exports = module.exports;`
  const footer = 'return module.exports; } });'
  const result = await build({
    entryPoints: [resolve(repoRoot, `${CLIENT_DIR}/index.tsx`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    loader: { '.css': 'text' },
    external: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'react-dom/client',
      '@deepseek-ai/cordis',
      '@deepseek-ai/dsh-client-ui-slots',
      '@deepseek-ai/dsh-client-ui-primitives',
    ],
    banner: { js: banner },
    footer: { js: footer },
    jsx: 'automatic',
    logLevel: 'silent',
  })
  const bundle = result.outputFiles[0].text
  assert.ok(bundle.startsWith('window.__ModuleLoader__.load('))
  const decoded = bundle
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  const attrs = decoded.replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')
  for (const marker of [
    'data-nwm-side="native-chain"',
    'data-nwm-side="notes"',
    'data-nwm-side="receipts"',
    'data-nwm-side="sources-review"',
    'data-nwm-side="scope"',
    'data-nwm-side="legacy-trace"',
    'data-nwm-side="auto-turn"',
    'data-nwm-side="recall-item"',
    'data-nwm-side="pending"',
    'data-workbench-memory-auto',
    'data-workbench-memory-auto-settings',
    'data-nwm-auto-setting="retentionDays"',
    'data-nwm-turn-aggregate',
    'data-nwm-action="restore-source"',
    'data-nwm-review-source',
  ]) {
    assert.ok(decoded.includes(marker) || attrs.includes(marker), `fresh bundle carries ${marker}`)
  }
  for (const attr of ['data-nwm-stage=step.key', 'data-nwm-count=step.key', 'data-workbench-memory-toggle', 'data-workbench-memory-panel', 'data-workbench-memory-summary']) {
    assert.ok(attrs.includes(attr), `fresh bundle carries ${attr}`)
  }
  assert.equal(decoded.includes('我的记忆'), false)
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(bundle), false)
})
