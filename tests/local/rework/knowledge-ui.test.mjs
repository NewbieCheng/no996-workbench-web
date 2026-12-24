/**
 * Rework 12 · 知识库 overview-first + UI v3 checks.
 *
 * Covers the pure overview model (full counts from /meta, category filters by
 * the existing top-level directory framework only, explicit 7-day window for
 * changes, unavailable fields never turned into 0/sample numbers), the setup
 * landing state, the UI v3 shared shell contract and retained secondary
 * features. Real browser/Host checks are separate and are listed in the
 * rework acceptance report.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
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

async function knowledgeClientFiles() {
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

test('UI v3 source and built client: shared page shell, overview, library, retained hooks, honest states', async () => {
  const [indexOnly, overviewSrc, modelSrc, css, built, onboardingSrc, modeSrc] = await Promise.all([
    read('src/client/index.tsx'),
    read('src/client/overview.tsx'),
    read('src/client/overview-model.ts'),
    read('src/client/styles.css'),
    read('lib/client.js'),
    read('src/client/onboarding.tsx'),
    read('src/client/ui-mode-model.ts'),
  ])
  const sourceFiles = await knowledgeClientFiles()
  const allClientSources = await Promise.all(sourceFiles.map(async (rel) => [rel, await read(rel)]))
  const indexSrc = allClientSources.map(([, source]) => source).join('\n')
  const tsxSources = allClientSources.filter(([rel]) => rel.endsWith('.tsx'))
  const decoded = decodeEscapes(built)
  const clientAttr = decoded.replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')
  const combinedTsx = `${tsxSources.map(([, source]) => source).join('\n')}\n${overviewSrc}\n${onboardingSrc}`
  const combined = `${combinedTsx}\n${modelSrc}`

  // Shared UI v3 shell: PageShell + PageHeader + PageBody, no native controls.
  for (const shared of ['PageShell', 'PageHeader', 'PageBody', 'Button', 'IconButton', 'Pressable', 'Select', 'SearchField', 'Input', 'TextArea', 'Segmented', 'MenuButton', 'Dialog', 'ConfirmDialog', 'StatsStrip', 'NavRow', 'Chip', 'Banner', 'EmptyState', 'Skeleton', 'SkeletonRows']) {
    assert.ok(`\n${combinedTsx}`.includes(shared) || css.includes(shared), `shared UI vocabulary referenced: ${shared}`)
  }
  assert.ok(indexSrc.includes("shared/workbench-ui/client/ui"), 'index imports the shared UI layer')
  assert.ok(overviewSrc.includes("shared/workbench-ui/client/ui"), 'overview imports the shared UI layer')
  assert.ok(indexSrc.includes('PageShell') && indexSrc.includes('PageHeader') && indexSrc.includes('PageBody'), 'panel renders shared PageShell/PageHeader/PageBody')
  assert.ok(indexSrc.includes('title="知识库"'), 'PageHeader title is 知识库')
  assert.ok(indexSrc.includes("'data-nkb-tab': t.id"), 'tabs carry data-nkb-tab')
  assert.ok(indexSrc.includes("'data-nkb-tab':") && indexSrc.includes('nkb-panel-'), 'tab panel ids kept')
  assert.ok(indexSrc.includes('useState<Tab>(() => knowledgeDefaultTab(uiMode))'), 'ordinary first entry defaults by mode (user: projects hall)')
  assert.ok(indexSrc.includes('setTab(knowledgeDefaultTab(uiMode))'), 'onboarding/setup completion lands on the mode default tab')
  assert.ok(indexSrc.includes('data-nkb-project-detail') && indexSrc.includes('data-nkb-project-back'), 'whole-page project detail hooks present')
  assert.ok(indexSrc.includes('data-nkb-project-star') && indexSrc.includes('data-nkb-project-category-filter'), 'project hall star/filter hooks present')
  assert.ok(indexSrc.includes('data-nkb-recent-filter') && indexSrc.includes('data-nkb-sync-details'), 'recent grouping + sync details hooks present')
  assert.ok(onboardingSrc.includes('includeExamples') && onboardingSrc.includes('examplesEligible'), 'onboarding can request starter examples')
  for (const tab of ["id: 'home'", "id: 'library'", "id: 'projects'", "id: 'skills'", "id: 'recent'"]) {
    assert.ok(modeSrc.includes(tab), `tab def present: ${tab}`)
  }

  // Overview body: StatsStrip + NavRow + quiet empty/more states.
  assert.ok(overviewSrc.includes('StatsStrip'), 'overview uses shared StatsStrip')
  assert.ok(overviewSrc.includes('NavRow'), 'overview uses shared NavRow')
  assert.ok(overviewSrc.includes("'data-nkb-stat': 'docs'") && overviewSrc.includes("'data-nkb-stat': 'projects'") && overviewSrc.includes("'data-nkb-stat': 'recent'"), 'three real overview stats')
  assert.ok(overviewSrc.includes("'data-nkb-entry': entry.key"), 'NavRow keeps data-nkb-entry')
  assert.ok(overviewSrc.includes('data-nkb-overview') && overviewSrc.includes('data-nkb-more') && overviewSrc.includes('data-nkb-more-skills'), 'overview hooks kept')
  assert.ok(overviewSrc.includes('data-nkb-action="search-material"'), 'search action kept in overview')
  assert.ok(indexSrc.includes("'data-nkb-action': 'add-material'"), 'add-material action reachable from the header status menu')
  assert.ok(indexSrc.includes('data-nkb-sync') && indexSrc.includes('data-nkb-reconfigure'), 'sync and settings header actions kept')
  assert.ok(modeSrc.includes('自动同步 · 文件监听') && indexSrc.includes('立即同步') && indexSrc.includes('知识库设置') && indexSrc.includes('数据根与同步'), 'status/sync/settings copy present')
  assert.ok(indexSrc.includes('data-nkb-overview-unconfigured') || overviewSrc.includes('data-nkb-overview-unconfigured'), 'unconfigured guide hook kept')
  assert.ok(overviewSrc.includes('data-nkb-action="setup-root"') || onboardingSrc.includes('data-nkb-action="setup-root"'), 'setup guide action kept')
  assert.ok(overviewSrc.includes('选择知识库位置') || onboardingSrc.includes('初始化知识库'), 'root choose copy kept')
  assert.ok(onboardingSrc.includes('data-nkb-root-input') && onboardingSrc.includes('data-nkb-preview-btn') && onboardingSrc.includes('data-nkb-confirm-btn'), 'onboarding scan/confirm hooks kept')
  assert.ok(indexSrc.includes('data-nkb-include-templates') && indexSrc.includes('data-nkb-count-missing') && indexSrc.includes('data-nkb-count-existing') && indexSrc.includes('data-nkb-count-conflict'), 'setup preview hooks kept')
  assert.ok(indexSrc.includes('<KnowledgeOnboarding') && onboardingSrc.includes('export function KnowledgeOnboarding'), 'V2 onboarding is mounted for first-run initialization')
  assert.ok(indexSrc.includes('mode="reconfigure"') && indexSrc.includes('onDone={handleSetupDone}'), 'reconfigure keeps the existing preview/confirm flow')

  // Page header is the only header; no bottom footer / version / data-root strip.
  assert.equal(/nkb-footer/.test(combined), false, 'no nkb-footer JSX')
  assert.equal(/\bnkb-footer\b/.test(css), false, 'no nkb-footer CSS')
  assert.equal(/\bnkb-header\b/.test(`${combinedTsx}\n${css}`), false, 'no old nkb-header implementation')
  assert.equal(/插件 no996-workbench-knowledge v/.test(`${combined}\n${css}`), false, 'no plugin version footer text')
  assert.equal(/停用或卸载插件不会删除知识库文件/.test(`${combined}\n${css}`), false, 'no footer explanation strip')

  // Library: full-height split, tree hooks, search/category hooks, editor/dialog hooks.
  for (const hook of [
    'data-nkb-panel="library"',
    'data-nkb-tree',
    'data-nkb-tree-dir={node.rel || node.name}',
    'data-nkb-tree-file={node.rel}',
    'data-nkb-search-input',
    'data-nkb-search-results',
    'data-nkb-search-result={r.rel}',
    'data-nkb-search-clear',
    'data-nkb-search-include-archive',
    'data-nkb-include-archive',
    'data-nkb-search-btn',
    'data-nkb-toggle-new-doc',
    'data-nkb-new-doc',
    'data-nkb-new-doc-dir',
    'data-nkb-new-doc-name',
    'data-nkb-new-doc-create',
    'data-nkb-editor',
    'data-nkb-editor-mode',
    'data-nkb-textarea',
    'data-nkb-save',
    'data-nkb-saved',
    'data-nkb-dirty',
    'data-nkb-field="goal"',
    'data-nkb-edit-toggle',
    'data-nkb-split',
    'data-nkb-more',
    'data-nkb-open-move',
    'data-nkb-delete',
    'data-nkb-move-dir',
    'data-nkb-move-name',
    'data-nkb-move-confirm',
    'data-nkb-target',
    'data-nkb-view',
    'data-nkb-back',
    'data-nkb-copy-path',
  ]) {
    assert.ok(combinedTsx.includes(hook) || css.includes(hook), `source carries ${hook}`)
  }
  assert.ok(indexSrc.includes('data-nkb-category-bar={categoryFilter}'), 'library keeps the active category visible')
  assert.ok(indexSrc.includes('data-nkb-clear-category'), 'category filter can be cleared')
  assert.ok(indexSrc.includes('data-nkb-category-empty'), 'empty category state offers a recovery path')
  assert.ok(indexSrc.includes('data-nkb-category-search-empty'), 'search distinguishes empty category from empty results')
  assert.equal(indexSrc.includes('meta.docsCount ?? allFiles.length'), false, 'partial tree file count never substitutes for full docs count')
  assert.equal(indexSrc.includes('? allFiles.length'), false, 'no tree fallback for authoritative counts')

  // Projects / skills / recent hooks.
  for (const hook of [
    'data-nkb-project-id',
    'data-nkb-project-card',
    'data-nkb-project-new',
    'data-nkb-project-create',
    'data-nkb-project-name',
    'data-nkb-project-category',
    'data-nkb-project-owner',
    'data-nkb-project-goal',
    'data-nkb-project-next',
    'data-nkb-delivery-select',
    'data-nkb-set-delivery',
    'data-nkb-open-delivery',
    'data-nkb-drafts',
    'data-nkb-delivery-none',
    'data-nkb-skill',
    'data-nkb-skills-notice',
    'data-nkb-open-skill',
    'data-nkb-revision',
    'data-nkb-state',
    'data-nkb-check-now',
    'data-nkb-recent',
    'data-nkb-sync-status',
    'data-nkb-changes',
  ]) {
    assert.ok(indexSrc.includes(hook), `retained feature: ${hook}`)
  }
  assert.ok(combined.includes('不执行脚本、不联网、不安装、不启用'), 'skill management stays collapsed and non-executing')
  assert.ok(indexSrc.includes('绝不执行脚本、不联网、不安装、不启用、不注入指令'), 'skills view states the no-execution boundary')

  // Right sidebar + reader hooks/registration.
  for (const hook of [
    'data-workbench-knowledge-summary',
    'data-nkb-sidebar-summary',
    'data-nkb-side-state',
    'data-nkb-side-session',
    'data-nkb-side-revision',
    'data-nkb-side-meta',
    'data-nkb-side-project-select',
    'data-nkb-side-open-delivery',
    'data-nkb-side-pinned-item',
    'data-nkb-side-pick-toggle',
    'data-nkb-side-open',
    'data-nkb-sidebar-reader',
    'data-nkb-reader',
    'data-nkb-reader-title',
    'data-nkb-reader-refresh',
  ]) {
    assert.ok(indexSrc.includes(hook), `right rail hook kept: ${hook}`)
  }
  assert.ok(indexSrc.includes('openContent(READER_KIND') && indexSrc.includes('sidebarRightTabs.register'), 'native right-sidebar split registration kept')
  assert.ok(indexSrc.includes('MarkdownText') && indexSrc.includes('MarkdownDelegateProvider'), 'official Markdown reader kept')
  assert.ok(indexSrc.includes('NO_SESSION_SPLIT_MESSAGE'), 'no-session split message kept')

  // No native form tags / raw buttons in page TSX, no direct official Button/Input/Modal/SegmentedControl.
  for (const [name, source] of [['index.tsx', indexOnly], ['overview.tsx', overviewSrc], ...tsxSources]) {
    const native = source.match(/<(select|option|input|textarea|button)(?=[\s>/])/g)
    assert.equal(native, null, `${name} uses shared controls/Pressable instead of native ${native?.join(', ')}`)
  }
  for (const [name, source] of [['index.tsx', indexOnly], ['overview.tsx', overviewSrc], ...tsxSources]) {
    const blocks = [...source.matchAll(/import\s*\{([\s\S]*?)\}\s*from\s*['"]@deepseek-ai\/dsh-client-ui-primitives['"]/g)]
    const imports = blocks.map((match) => match[1]).join(',')
    for (const banned of ['Button', 'Input', 'Modal', 'SegmentedControl', 'SelectField']) {
      const pattern = new RegExp(`(^|[\\s,{])${banned}([\\s,}]|$)`)
      assert.equal(pattern.test(imports), false, `${name} should not import official ${banned}`)
    }
  }

  // No hardcoded colors in TSX/CSS, no iframe.
  for (const [name, source] of [['index.tsx', indexOnly], ['overview.tsx', overviewSrc], ...tsxSources, ['styles.css', css]]) {
    assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(source), false, `${name} contains hardcoded hex colors`)
    assert.equal(/\b(?:rgba?|hsla?)\(/.test(source), false, `${name} contains hardcoded rgb/hsl colors`)
  }
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(built), false, 'no iframe')
  assert.equal(/(^|\n)\s*body\s*\{/.test(css), false, 'CSS stays scoped')

  // CSS keeps theme tokens and v3 layout hooks.
  assert.ok(css.includes('--nkb-surface') && css.includes('--nkb-fg'), 'uses theme tokens for light/dark')
  assert.ok(css.includes('.nkb-library__split') && css.includes('.nkb-library__side') && css.includes('.nkb-editor'), 'library split CSS present')
  assert.ok(css.includes('@media (max-width: 960px)') && css.includes('@media (max-width: 900px)'), 'responsive breakpoints present')
  assert.ok(css.includes('.nkb-sync-btn__label') && css.includes('.nkb-status--header .nkb-status__text'), 'narrow header hides status text / sync label')
  assert.ok(css.includes('.nkb-project-deck') && css.includes('.nkb-project-detail') && css.includes('.nkb-skill-grid') && css.includes('.nkb-recent-group'), 'project hall/detail/skills/recent CSS present')
  assert.ok(css.includes('.nkb-root .nkb-body'), 'body inset scoped to the knowledge root')
  assert.ok(css.includes('--wb-radius-lg') && css.includes('--wb-fs-sm'), 'shared tokens reused')

  // No fake upload: add material goes through the existing create-document dialog.
  assert.ok(indexSrc.includes('setShowNewDoc(true)') && !indexSrc.includes('type="file"'), 'no fake upload control')

  for (const marker of [
    'data-nkb-overview',
    'data-nkb-action="add-material"',
    'data-nkb-entry',
    '选择知识库位置',
    'data-nkb-more-skills',
    '近 ',
    'data-nkb-tab',
    'data-nkb-stat',
    'data-workbench-knowledge-panel',
    'data-nkb-search-input',
    'data-nkb-tree',
    'data-nkb-editor',
    'data-nkb-reader',
    'data-nkb-sidebar-reader',
    'data-nkb-summary',
    'data-nkb-reconfigure',
    'data-nkb-sync',
    'wb-topbar',
  ]) {
    assert.ok(clientAttr.includes(marker), `built client carries ${marker}`)
  }
  assert.equal(/nkb-footer/.test(decoded), false, 'built client has no footer')
})
