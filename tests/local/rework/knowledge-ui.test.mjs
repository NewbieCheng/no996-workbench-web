/**
 * Rework 12 · 知识库 overview-first checks.
 *
 * Covers the pure overview model (full counts from /meta, category filters by
 * the existing top-level directory framework only, explicit 7-day window for
 * changes, unavailable fields never turned into 0/sample numbers), the setup
 * landing state, and retained secondary features. Real browser/Host checks are
 * separate and are listed in the rework acceptance report.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  KNOWLEDGE_ENTRIES,
  KNOWLEDGE_RECENT_WINDOW_DAYS,
  buildKnowledgeOverview,
  filterKnowledgeTree,
  knowledgeCategoryLabel,
  knowledgeCategoryOfRel,
} from '../../../plugins/workbench-knowledge/src/client/overview-model.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const pluginDir = join(root, 'plugins', 'workbench-knowledge')
const read = (path) => readFile(join(pluginDir, path), 'utf8')

const decodeEscapes = (text) => text
  .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

test('overview model: existing top-level directory classification, no extension guessing', () => {
  assert.deepEqual(KNOWLEDGE_ENTRIES.map((entry) => entry.key), ['all', 'corpus', 'styles', 'projects', 'recent'])
  assert.equal(knowledgeCategoryOfRel('04-业务项目/测试项目/00-项目说明/README.md'), 'corpus')
  assert.equal(knowledgeCategoryOfRel('06-知识与方法论/文章.md'), 'corpus')
  assert.equal(knowledgeCategoryOfRel('08-AI工具与工作流/01-Skills技能库/x/SKILL.md'), 'corpus')
  assert.equal(knowledgeCategoryOfRel('01-关于我/07-表达与写作风格/口吻.md'), 'styles')
  assert.equal(knowledgeCategoryOfRel('07-内容资产/03-案例库/故事.md'), 'styles')
  assert.equal(knowledgeCategoryOfRel('02-用户与客户/product.md'), 'other', 'business name in filename does not classify')
  assert.equal(knowledgeCategoryOfRel('03-收集箱/05-图片与截图/shot.md'), 'other')
  assert.equal(knowledgeCategoryOfRel('10-历史归档/old.md'), 'other')
  assert.equal(knowledgeCategoryOfRel(''), 'other')
  assert.equal(knowledgeCategoryLabel('corpus'), '产品与规则')
  assert.equal(knowledgeCategoryLabel('styles'), '人设与写作风格')
  assert.equal(KNOWLEDGE_RECENT_WINDOW_DAYS, 7)

  const tree = [
    { name: '04-业务项目', rel: '04-业务项目', type: 'dir', children: [] },
    { name: '01-关于我', rel: '01-关于我', type: 'dir', children: [] },
    { name: '02-用户与客户', rel: '02-用户与客户', type: 'dir', children: [] },
  ]
  assert.deepEqual(filterKnowledgeTree(tree, 'all').map((node) => node.rel), ['04-业务项目', '01-关于我', '02-用户与客户'])
  assert.deepEqual(filterKnowledgeTree(tree, 'corpus').map((node) => node.rel), ['04-业务项目'])
  assert.deepEqual(filterKnowledgeTree(tree, 'styles').map((node) => node.rel), ['01-关于我'])
  assert.deepEqual(filterKnowledgeTree(tree, 'projects').map((node) => node.rel), ['04-业务项目', '01-关于我', '02-用户与客户'])
})

test('overview model: full counts from /meta, explicit 7-day range, missing fields unavailable', () => {
  const now = Date.UTC(2026, 11, 20, 2, 0, 0)
  const day = 24 * 60 * 60 * 1000
  const tree = [
    {
      name: '04-业务项目',
      rel: '04-业务项目',
      type: 'dir',
      children: [{ name: 'README.md', rel: '04-业务项目/README.md', type: 'file' }],
    },
    {
      name: '01-关于我',
      rel: '01-关于我',
      type: 'dir',
      children: [
        { name: 'a.md', rel: '01-关于我/a.md', type: 'file' },
        { name: 'b.png', rel: '01-关于我/b.png', type: 'file' },
      ],
    },
  ]
  const changeLog = [
    { revision: 4, type: 'updated', rel: '04-业务项目/README.md', at: new Date(now - day).toISOString() },
    { revision: 3, type: 'added', rel: '01-关于我/a.md', at: new Date(now - 6 * day).toISOString() },
    { revision: 2, type: 'updated', rel: '01-关于我/b.png', at: new Date(now - 8 * day).toISOString() },
    { revision: 1, type: 'removed', rel: 'old.md', at: 'not-a-date' },
  ]
  const model = buildKnowledgeOverview({
    meta: { docsCount: 5, projectsCount: 2, skillsCount: 1, revision: 4, lastChangeAt: changeLog[0].at },
    tree,
    projects: [{ id: 'p1' }, { id: 'p2' }],
    changeLog,
    changeLogState: 'ready',
    now,
  })
  assert.equal(model.docsCount, 5, 'full total comes from /meta, not the 3 tree files')
  assert.equal(model.projectsCount, 2)
  assert.equal(model.skillsCount, 1)
  assert.equal(model.categoryCounts.all, 5)
  assert.equal(model.categoryCounts.corpus, 1)
  assert.equal(model.categoryCounts.styles, 2, 'both files under 01-关于我 count for the styles category')
  assert.equal(model.categoryCounts.projects, 2)
  assert.equal(model.categoryCounts.recent, 2, 'only entries in the last 7 days count; old/invalid timestamps excluded')
  assert.equal(model.recent.available, true)
  assert.equal(model.recent.windowDays, 7)
  assert.equal(model.recent.trackedCount, 4)

  const loading = buildKnowledgeOverview({ meta: { docsCount: 5 }, tree, projects: [], changeLog: [], changeLogState: 'loading', now })
  assert.equal(loading.recent.count, null)
  assert.equal(loading.recent.pending, true)
  assert.equal(loading.categoryCounts.recent, null)
  assert.equal(loading.categoryCounts.corpus, 1, 'tree classification stays available while change history loads')

  const failed = buildKnowledgeOverview({ meta: { docsCount: 5 }, tree, projects: [], changeLog: [], changeLogState: 'error', now })
  assert.equal(failed.recent.available, false)
  assert.equal(failed.recent.count, null, 'failed change history is not reported as 0')

  // Missing meta counts must not fall back to partial tree counts.
  const partial = buildKnowledgeOverview({
    meta: {},
    tree,
    projects: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }],
    changeLog,
    changeLogState: 'ready',
    now,
  })
  assert.equal(partial.docsCount, null)
  assert.equal(partial.categoryCounts.all, null)
  assert.equal(partial.categoryCounts.corpus, null, 'partial tree count not used when authoritative total is missing')
  assert.equal(partial.categoryCounts.styles, null)
  assert.equal(partial.categoryCounts.projects, 3, 'projects list is an authoritative fallback when meta count absent')
  assert.equal(partial.projectsCount, 3)

  const missing = buildKnowledgeOverview({ meta: null, tree: null, projects: null, changeLog: null, changeLogState: 'idle' })
  assert.equal(missing.docsCount, null)
  assert.equal(missing.projectsCount, null)
  assert.equal(missing.skillsCount, null)
  assert.equal(missing.recent.count, null)
  assert.equal(missing.recent.pending, true)
  assert.equal(missing.categoryCounts.all, null)
})

test('source and built client: simple overview, one setup action, secondary retention, honest states', async () => {
  const [indexSrc, overviewSrc, modelSrc, css, built] = await Promise.all([
    read('src/client/index.tsx'),
    read('src/client/overview.tsx'),
    read('src/client/overview-model.ts'),
    read('src/client/styles.css'),
    read('lib/client.js'),
  ])
  const decoded = decodeEscapes(built)
  const clientAttr = decoded.replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')
  const combined = `${indexSrc}\n${overviewSrc}\n${modelSrc}`

  for (const hook of [
    'data-nkb-overview',
    'data-nkb-action="add-material"',
    'data-nkb-action="search-material"',
    'data-nkb-stat="docs"',
    'data-nkb-stat="projects"',
    'data-nkb-stat="recent"',
    'data-nkb-entry={entry.key}',
    'data-nkb-more',
    'data-nkb-more-skills',
    'data-nkb-overview-unconfigured',
    'data-nkb-action="setup-root"',
    '选择知识库位置',
    'data-nkb-back-overview',
  ]) {
    assert.ok(overviewSrc.includes(hook) || indexSrc.includes(hook), `source carries ${hook}`)
  }
  assert.ok(indexSrc.includes('view === \'overview\''), 'overview is the default rendering branch')
  assert.ok(indexSrc.includes('view, setView] = useState<\'overview\' | \'secondary\'>(\'overview\')'), 'default view is overview')
  assert.ok(indexSrc.includes("event.key !== 'Escape'"), 'Escape handler present for secondary/setup focus return')
  assert.ok(indexSrc.includes('data-nkb-category-bar={categoryFilter}'), 'library keeps the active category visible')
  assert.ok(indexSrc.includes('data-nkb-clear-category'), 'category filter can be cleared')
  assert.ok(indexSrc.includes('data-nkb-category-empty'), 'empty category state offers a recovery path')
  assert.ok(indexSrc.includes('data-nkb-category-search-empty'), 'search distinguishes empty category from empty results')
  assert.equal(indexSrc.includes('meta.docsCount ?? allFiles.length'), false, 'partial tree file count never substitutes for full docs count')
  assert.equal(indexSrc.includes('? allFiles.length'), false, 'no tree fallback for authoritative counts')
  // Secondary features stay reachable.
  for (const retained of [
    'data-nkb-tab={t.id}',
    'data-nkb-panel="library"',
    'data-nkb-search-input',
    'data-nkb-editor',
    'data-nkb-toggle-new-doc',
    'data-nkb-project-create',
    'data-nkb-set-delivery',
    'data-nkb-sync',
    'data-nkb-reconfigure',
    'data-nkb-sidebar-summary',
  ]) {
    assert.ok(`${indexSrc}\n${overviewSrc}`.includes(retained), `retained feature: ${retained}`)
  }
  assert.ok(combined.includes('不执行脚本、不安装、不启用'), 'skill management stays collapsed and non-executing')
  assert.ok(indexSrc.includes('onDone={handleSetupDone}') && indexSrc.includes('onCancel={closeSetupLanding}') && indexSrc.includes('onBack={closeSetupLanding}'), 'setup uses the existing preview/confirm flow with cancel and focus return')
  // No fake upload: add material goes through the existing create-document form.
  assert.ok(indexSrc.includes("setShowNewDoc(true)") && !indexSrc.includes('type="file"'), 'no fake upload control')
  assert.ok(css.includes('.nkb-frame--overview') && css.includes('@container') && css.includes('.nkb-ov-row'), 'overview responsive CSS present')
  assert.ok(css.includes('min-height: 60px'), 'row rhythm follows compact ~60px')
  assert.ok(css.includes('--nkb-surface') && css.includes('--nkb-fg'), 'overview uses theme tokens for light/dark')
  assert.equal(/(^|\n)\s*body\s*\{/.test(css), false, 'CSS stays scoped')
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(built), false, 'no iframe')

  for (const marker of [
    'data-nkb-overview',
    'data-nkb-action="add-material"',
    'data-nkb-entry',
    '选择知识库位置',
    'data-nkb-more-skills',
    '近 ',
  ]) {
    assert.ok(clientAttr.includes(marker), `built client carries ${marker}`)
  }
})
