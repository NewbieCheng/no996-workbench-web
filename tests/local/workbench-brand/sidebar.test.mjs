/**
 * Stage 06 sidebar IA helpers: pure read-only normalization, exact preset
 * matching, and static source boundaries. No DSH launch, no network, no
 * model calls, no credentials.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const sidebarDir = resolve(repoRoot, 'plugins/workbench-brand/src/client/sidebar')
const model = await import(pathToFileURL(resolve(sidebarDir, 'model.ts')).href)
const read = (relativePath) => readFileSync(resolve(repoRoot, relativePath), 'utf8')

test('normalizeCapabilityCatalog keeps real catalog fields only and labels preview honestly', () => {
  const raw = {
    generatedAt: '2026-12-19T13:00:00.000Z',
    textReady: false,
    imageReady: false,
    teamObservedReady: false,
    secretEnvelope: 'do-not-expose',
    items: [
      {
        id: 'product-images/generate@1',
        pageId: 'product-images',
        action: 'generate',
        version: 1,
        title: '产品细节图',
        category: 'image',
        availability: 'preview_only',
        reason: '仅预览，尚未接线',
        slotKey: 'draft',
        credentials: 'nope',
      },
      { id: 'malformed-without-title', title: '' },
    ],
  }
  const catalog = model.normalizeCapabilityCatalog(raw)
  assert.equal(catalog.items.length, 1, 'malformed entries are skipped, never invented')
  assert.deepEqual(Object.keys(catalog.items[0]).sort(), ['availability', 'category', 'id', 'reason', 'slotKey', 'title'])
  assert.equal(catalog.items[0].credentials, undefined)
  assert.equal(catalog.secretEnvelope, undefined)
  assert.equal(catalog.textReady, false)
  assert.equal(model.availabilityLabel('preview_only'), '仅预览（未接线）')
  assert.equal(model.availabilityLabel('ready'), '可用')
  assert.equal(model.availabilityLabel('needs_setup'), '待配置')
  assert.equal(model.categoryLabel('image'), '图片')
  assert.deepEqual(model.capabilityCounts(catalog), { total: 1, ready: 0, needsSetup: 0, previewOnly: 1, other: 0 })
  assert.throws(
    () => model.normalizeCapabilityCatalog({ items: [], textReady: false }),
    (error) => error instanceof model.SidebarDataError && error.code === 'BAD_RESPONSE',
  )
  assert.throws(() => model.normalizeCapabilityCatalog(null), (error) => error instanceof model.SidebarDataError)
})

test('normalizeSystemOverview whitelists plugin fields and keeps missing booleans unknown', () => {
  const raw = {
    product: '不加班 AI 工作台',
    architecture: 'official-dsh-web',
    dshVersion: null,
    nodeVersion: '24.22.3',
    observedAt: '2026-12-19T13:00:00.000Z',
    subscription: { source: 'official-settings', note: '不读取凭据', token: 'secret' },
    plugins: [
      {
        id: 'no996-workbench-brand', name: '不加班品牌', kind: 'tool', version: '0.1.0',
        installed: true, enabled: true, connected: true, statusLabel: '官方客户端插件',
        detail: '详情', readOnly: true, absolutePath: '/secret/path',
      },
      {
        id: 'unknown-plugin', name: '未知插件', kind: 'tool', version: null,
        installed: null, enabled: null, connected: null, statusLabel: '', detail: '', readOnly: false,
      },
    ],
    extra: 'drop',
  }
  const overview = model.normalizeSystemOverview(raw)
  assert.equal(overview.subscriptionNote, '不读取凭据')
  assert.equal(overview.plugins.length, 2)
  assert.equal(overview.plugins[0].absolutePath, undefined)
  assert.equal(overview.subscription, undefined, 'only the note leaves the normalizer')
  assert.equal(overview.extra, undefined)
  assert.equal(overview.plugins[1].enabled, null)
  assert.equal(model.triStateLabel(overview.plugins[1].enabled, '已启用', '已停用'), '未知')
  assert.equal(model.triStateLabel(false, '已启用', '已停用'), '已停用')
  assert.equal(model.triStateLabel(true, '已启用', '已停用'), '已启用')
  assert.throws(() => model.normalizeSystemOverview({ plugins: 'nope' }), (error) => error instanceof model.SidebarDataError)
})

test('normalizeKnowledgeProjects mirrors real knowledge data without inventing samples', () => {
  const raw = {
    revision: 7,
    projects: [
      {
        id: 'p1', name: '真实项目', category: '04-业务项目', rel: '04-业务项目/真实项目',
        owner: '', goal: '目标文本', next: '', createdAt: '2026-12-19T09:00:00.000Z',
        delivery: {
          rel: '04-业务项目/真实项目/05-成果与交付/交付.md', name: '交付.md', exists: true,
          updatedAt: '2026-12-19T10:00:00.000Z', hash: 'secret-hash', setAt: '2026-12-19T09:30:00.000Z',
        },
        drafts: [{ rel: 'a' }, { rel: 'b' }],
        absolutePath: '/secret/path',
      },
      { id: 'p2', name: '无交付项目', delivery: null, drafts: [], owner: '张三' },
    ],
  }
  const view = model.normalizeKnowledgeProjects(raw)
  assert.equal(view.revision, 7)
  assert.equal(view.projects.length, 2)
  assert.equal(view.projects[0].name, '真实项目')
  assert.equal(view.projects[0].owner, '', 'missing fields stay empty so the UI can show 待补充')
  assert.deepEqual(view.projects[0].delivery, {
    name: '交付.md', rel: '04-业务项目/真实项目/05-成果与交付/交付.md', exists: true, updatedAt: '2026-12-19T10:00:00.000Z',
  })
  assert.equal(view.projects[0].draftCount, 2)
  assert.equal(view.projects[0].absolutePath, undefined)
  assert.equal(view.projects[1].delivery, null)
  assert.deepEqual(model.normalizeKnowledgeProjects({ projects: [] }).projects, [])
  assert.throws(() => model.normalizeKnowledgeProjects({ projects: 'nope' }), (error) => error instanceof model.SidebarDataError)
  assert.match(model.knowledgeErrorHint(new model.SidebarDataError('not found', 'HTTP_404', 404)), /停用/)
  assert.match(model.knowledgeErrorHint(new model.SidebarDataError('boom', 'X', 500)), /不会用示例项目/)
})

test('stage-3 template normalization and member matching use exact presetId only', () => {
  const listed = model.normalizeTemplates({
    defaultTemplateId: 't1',
    templates: [
      {
        id: 't1', name: '模板一', tagline: '标语', description: '说明',
        roles: [
          { id: 'r1', name: '总指挥', presetId: 'p-lead', lead: true, extra: 'drop' },
          { id: 'r2', name: '文案岗', presetId: 'p-copy' },
        ],
      },
      { id: 't2', name: '模板二', roles: [{ id: 'r3', name: '审核岗', presetId: 'p-review', reviewer: true }] },
    ],
  })
  assert.equal(listed.templates.length, 2)
  assert.equal(listed.templates[0].roles[0].extra, undefined)
  assert.equal(model.totalRoleCount(listed.templates), 3)
  assert.equal(listed.defaultTemplateId, 't1')
  const state = model.normalizeStage3State({
    version: 1, adoptedTemplateId: 't1', updatedAt: '2026-12-19T10:00:00.000Z',
    presetIds: ['p-lead', 'p-copy', 42, null],
  })
  assert.deepEqual(state.presetIds, ['p-lead', 'p-copy'])
  assert.equal(state.adoptedTemplateId, 't1')
  assert.deepEqual(model.findPresetRole(listed.templates, 'p-copy'), { templateName: '模板一', roleName: '文案岗' })
  assert.equal(model.findPresetRole(listed.templates, '文案岗'), null, 'role names never match')
  assert.equal(model.findPresetRole(listed.templates, undefined), null)
  assert.equal(model.findPresetRole(listed.templates, ''), null)
  assert.equal(model.findPresetRole(listed.templates, 'p-unknown'), null)
  assert.equal(model.normalizeStage3State({ adoptedTemplateId: null, presetIds: [] }).adoptedTemplateId, null)
  assert.throws(() => model.normalizeTemplates({}), (error) => error instanceof model.SidebarDataError)
  assert.throws(() => model.normalizeStage3State(null), (error) => error instanceof model.SidebarDataError)
})

test('display helpers are deterministic and never invent task or member state', () => {
  assert.equal(model.formatTimestamp('not-a-date'), '')
  assert.equal(model.formatTimestamp(null), '')
  assert.equal(model.formatTimestamp(''), '')
  assert.match(model.formatTimestamp('2026-12-19T10:00:00.000Z'), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
  assert.equal(model.taskStatusLabel('in_progress'), '进行中')
  assert.equal(model.taskStatusLabel('completed'), '已完成')
  assert.equal(model.taskStatusLabel('weird-status'), 'weird-status', 'unknown statuses pass through instead of being guessed')
  assert.equal(model.taskStatusLabel(undefined), '状态未知')
  assert.equal(model.sessionOptionLabel({ id: 'session-123456789', title: '测试会话', running: true }), '测试会话（session-1234…） · 运行中')
  assert.equal(model.sessionOptionLabel({ id: 's1', running: false }), 's1')
  assert.equal(model.memberDisplayName({ id: 'm1' }), 'm1')
  assert.equal(model.memberDisplayName({ id: 'm1', name: '原名', label: '标签名' }), '标签名')
  assert.equal(model.taskDisplayTitle({ id: 'task-1' }), '任务 task-1')
  assert.equal(model.taskDisplayTitle({ id: 'task-1', subject: '真实主题' }), '真实主题')
  assert.equal(model.describeDataError(new Error('网络失败'), '后备'), '网络失败')
  assert.equal(model.describeDataError(null, '后备'), '后备')
})

test('sidebar sources stay read-only, scoped, and honest about native panel actions', () => {
  const files = readdirSync(sidebarDir).filter((name) => /\.(ts|tsx)$/.test(name))
  assert.ok(files.includes('model.ts') && files.includes('api.ts'))
  const sourceOf = (name) => read(`plugins/workbench-brand/src/client/sidebar/${name}`)
  const apiSource = sourceOf('api.ts')
  // Only GET requests; no write verbs, storage, credentials, popups, or postMessage.
  assert.equal(/method:\s*'(POST|PUT|PATCH|DELETE)'/.test(apiSource), false)
  assert.equal(/\b(?:localStorage|sessionStorage|indexedDB|document\.cookie|window\.open|postMessage)\b/.test(apiSource), false)
  assert.ok(apiSource.includes("method: 'GET'"))
  for (const path of ['/local/v1/capabilities/catalog', '/local/v1/system/overview', '/api/workbench-knowledge/projects']) {
    assert.ok(apiSource.includes(path), `missing read-only route ${path}`)
  }
  const otherSources = files.filter((name) => name !== 'api.ts').map(sourceOf).join('\n')
  assert.equal(/\bfetch\s*\(/.test(otherSources), false, 'all panel network reads stay inside sidebar/api.ts')
  const all = `${apiSource}\n${otherSources}`
  assert.equal(/\b(?:localStorage|sessionStorage|document\.cookie|dangerouslySetInnerHTML|postMessage)\b/.test(all), false)
  for (const attribute of ['data-no996-sidebar-panel="agents"', 'data-no996-sidebar-panel="tools"', 'data-no996-sidebar-panel="projects"']) {
    assert.ok(all.includes(attribute), `missing ${attribute}`)
  }
  for (const callback of ['openWorkbench', 'openConversation', 'openPlugins', 'openKnowledge']) {
    assert.ok(all.includes(callback), `missing injected navigation ${callback}`)
  }
  assert.equal(/SAMPLE_|mockProjects|sampleProjects|fakeMembers|fakeTasks/.test(all), false, 'no fabricated data fixtures ship in panels')
  // The three overviews must keep explicit load/error/retry markers and aria labels.
  for (const panel of ['agents', 'tools', 'projects']) {
    assert.ok(all.includes(`aria-label="不加班 · ${panel === 'agents' ? '智能体概览' : panel === 'tools' ? '工具与能力概览' : '项目概览'}"`), `missing aria-label for ${panel}`)
  }
  assert.ok(all.includes('role="alert"'))
  assert.ok(all.includes('role="status"'))
  assert.ok(all.includes('data-no996-side-retry'))

  const indexSource = read('plugins/workbench-brand/src/client/index.tsx')
  assert.ok(indexSource.includes("key: 'no996.agents'"), 'missing sidebar team overview entry')
  // 我的面板/我的项目 were intentionally removed by user direction and are
  // available from the workbench instead of duplicate sidebar entries.
  assert.equal(indexSource.includes("key: 'no996.tools'"), false)
  assert.equal(indexSource.includes("key: 'no996.projects'"), false)
  assert.ok(indexSource.includes("const KNOWLEDGE_PANEL_ID = 'no996.workbench-knowledge'"))
  assert.ok(indexSource.includes("import sidebarCss from './sidebar.css'"))
  assert.ok(indexSource.includes('${sidebarCss}'), 'sidebar.css is included in the injected plugin-owned style text')

  const css = read('plugins/workbench-brand/src/client/sidebar.css')
  assert.equal(css.includes(':root'), false, 'must not rewrite root theme variables')
  assert.ok(css.includes('body[data-ds-dark-theme]'))
  assert.ok(css.includes('prefers-reduced-motion'))
  assert.ok(css.includes('@media (max-width: 760px)'))
  assert.match(css, /\.no996-side-page\s*\{[^}]*overflow-x:\s*hidden/)
  assert.equal(/\.(?!no996-side-)[a-zA-Z][a-zA-Z0-9_-]*\s*\{/.test(css.replace(/:is\([^)]*\)/g, '').replace(/body\[data-ds-dark-theme\]/g, '')), false, 'all rule selectors stay under .no996-side-*')
})
