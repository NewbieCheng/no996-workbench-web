/**
 * Rework 11 · 记忆 overview-first checks.
 *
 * Covers the pure overview model (real field mapping, dedupe, missing fields
 * never turned into 0/sample numbers, explicit case marker only), static
 * source/built hooks, and the retained secondary features. No browser or
 * real Host is claimed here; see the rework acceptance report for what still
 * needs a real Web Host run.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  OVERVIEW_CATEGORIES,
  activityKindLabel,
  buildMemoryOverview,
  isExplicitCaseDoc,
  matchesMemoryFilter,
  memoryCategoryLabel,
  memoryCategoryOf,
} from '../../../plugins/workbench-memory/src/client/overview-model.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const pluginDir = join(root, 'plugins', 'workbench-memory')
const read = (path) => readFile(join(pluginDir, path), 'utf8')

async function memoryClientTsxFiles() {
  const files = []
  async function walk(rel) {
    for (const entry of await readdir(join(pluginDir, rel), { withFileTypes: true })) {
      const child = `${rel}/${entry.name}`
      if (entry.isDirectory()) await walk(child)
      else if (entry.name.endsWith('.tsx')) files.push(child)
    }
  }
  await walk('src/client')
  return files.sort()
}

const decodeEscapes = (text) => text
  .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

test('overview model: maps explicit templates only, never guesses from keywords', () => {
  assert.deepEqual(OVERVIEW_CATEGORIES.map((item) => item.key), ['profile', 'preference', 'business', 'experience'])
  assert.equal(memoryCategoryOf({ templateKey: 'profile' }), 'profile')
  assert.equal(memoryCategoryOf({ templateKey: 'persona' }), 'profile')
  assert.equal(memoryCategoryOf({ templateKey: 'preference' }), 'preference')
  assert.equal(memoryCategoryOf({ templateKey: 'writing_rule' }), 'preference')
  assert.equal(memoryCategoryOf({ templateKey: 'product_fact' }), 'business')
  assert.equal(memoryCategoryOf({ templateKey: 'knowledge' }), 'business')
  assert.equal(memoryCategoryOf({ templateKey: 'experience' }), 'experience')
  assert.equal(memoryCategoryOf({ templateKey: 'case' }), 'experience')
  assert.equal(memoryCategoryOf({ templateKey: 'blank' }), 'uncategorized')
  assert.equal(memoryCategoryOf({ templateKey: 'custom_skill' }), 'uncategorized')
  // Keyword/title/tag content must not silently move a record to a category.
  assert.equal(
    memoryCategoryOf({ templateKey: '', title: '个人偏好：写作风格', body: '朋友圈文案', tags: ['preference'] }),
    'uncategorized',
  )
  assert.equal(memoryCategoryOf({ type: 'custom_x', title: '产品知识' }), 'uncategorized')
  assert.equal(memoryCategoryLabel('case'), '优秀案例')
  assert.equal(memoryCategoryLabel('uncategorized'), '未分类')
})

test('overview model: real counts, dedupe, archived excluded and pending from proposals', () => {
  const snapshot = {
    documents: [
      { id: 'm1', title: '阿澄身份', templateKey: 'profile', status: 'active', revision: 2, updatedAt: '2026-12-19T10:00:00Z' },
      { id: 'm1', title: '阿澄身份（重复）', templateKey: 'profile', status: 'active', revision: 2, updatedAt: '2026-12-19T10:00:00Z' },
      { id: 'm2', title: '写作偏好', templateKey: 'preference', status: 'active', updatedAt: '2026-12-18T10:00:00Z' },
      { id: 'm3', title: '产品规格', templateKey: 'product_fact', status: 'active', updatedAt: '2026-12-17T10:00:00Z' },
      { id: 'm4', title: '复盘一', templateKey: 'experience', status: 'active', updatedAt: '2026-12-16T10:00:00Z' },
      { id: 'm5', title: '案例一', templateKey: 'case', status: 'active', updatedAt: '2026-12-15T10:00:00Z' },
      { id: 'm6', title: '归档案例', templateKey: 'case', status: 'archived', updatedAt: '2026-12-14T10:00:00Z' },
      { id: 'm7', title: '自定义模板', templateKey: 'custom_thing', status: 'active', updatedAt: '2026-12-13T10:00:00Z' },
      { id: 'm8', title: '无模板字段', status: 'active', updatedAt: '2026-12-12T10:00:00Z' },
    ],
    templates: [{ key: 'profile', name: '本人档案' }, { key: 'case', name: '案例' }],
    proposals: [
      { id: 'p1', status: 'pending' },
      { id: 'p2', status: 'pending' },
      { id: 'p3', status: 'accepted' },
    ],
    activities: [
      { id: 'a1', kind: 'document.updated', summary: '修改标题与正文', at: '2026-12-19T10:01:00Z', documentId: 'm1', actor: 'user' },
      { id: 'a2', kind: 'proposal.accepted', summary: '确认提案并写入', at: '2026-12-18T09:00:00Z', documentId: null, actor: 'user' },
    ],
  }
  const model = buildMemoryOverview(snapshot)
  assert.equal(model.ready, true)
  assert.equal(model.entries, 7, 'archived and duplicate ids are excluded from active entries')
  assert.equal(model.archived, 1)
  assert.deepEqual(model.categoryCounts, { profile: 1, preference: 1, business: 1, experience: 2, uncategorized: 2 })
  assert.deepEqual(model.caseStat, { available: true, count: 1 }, 'only explicit case template counts, archived excluded')
  assert.equal(model.pending, 2)
  assert.equal(model.updates.available, true)
  assert.equal(model.updates.items.length, 2)
  assert.equal(model.updates.items[0].kindLabel, '修改记忆')
  assert.equal(model.updates.items[0].documentTitle, '阿澄身份')
  assert.equal(model.updates.items[1].kindLabel, '确认提案并写入')
  assert.equal(model.recentDocuments.length, 8)
  assert.equal(model.recentDocuments[0].id, 'm1')

  assert.equal(matchesMemoryFilter(snapshot.documents[5], 'case'), true)
  assert.equal(matchesMemoryFilter(snapshot.documents[4], 'case'), false)
  assert.equal(matchesMemoryFilter(snapshot.documents[7], 'uncategorized'), true)
  assert.equal(matchesMemoryFilter(snapshot.documents[0], 'all'), true)
  assert.equal(isExplicitCaseDoc({ templateKey: 'experience' }), false)
  assert.equal(activityKindLabel('unknown.kind'), 'unknown.kind')
})

test('overview model: missing fields stay unavailable instead of showing zero or sample data', () => {
  const empty = buildMemoryOverview(null)
  assert.equal(empty.ready, false)
  assert.equal(empty.entries, null)
  assert.equal(empty.pending, null)
  assert.equal(empty.categoryCounts, null)
  assert.deepEqual(empty.caseStat, { available: false, count: null })
  assert.equal(empty.updates.available, false)
  assert.equal(empty.updates.items.length, 0)

  const partial = buildMemoryOverview({
    documents: [{ id: 'm1', title: '没有模板标记', status: 'active' }],
  })
  assert.equal(partial.entries, 1)
  assert.equal(partial.pending, null, 'missing proposals array is not reported as 0')
  assert.equal(partial.updates.available, false, 'missing activities array is not reported as no updates')
  assert.deepEqual(partial.caseStat, { available: false, count: null }, 'case statistic is hidden when no explicit marker field/template exists')
  assert.equal(partial.categoryCounts.uncategorized, 1)

  const realZero = buildMemoryOverview({ documents: [], templates: [{ key: 'case' }], proposals: [], activities: [] })
  assert.equal(realZero.entries, 0)
  assert.equal(realZero.pending, 0)
  assert.deepEqual(realZero.caseStat, { available: true, count: 0 })
  assert.equal(realZero.updates.available, true)
  assert.equal(realZero.updates.items.length, 0)
})

test('UI v3 source: shared shell/components, no native form controls or raw colors, retained hooks', async () => {
  const [indexOnly, overviewSrc, modelSrc, css, built] = await Promise.all([
    read('src/client/index.tsx'),
    read('src/client/overview.tsx'),
    read('src/client/overview-model.ts'),
    read('src/client/panel.css'),
    read('lib/client.js'),
  ])
  const tsxFiles = await memoryClientTsxFiles()
  const allTsx = await Promise.all(tsxFiles.map(async (rel) => [rel, await read(rel)]))
  const indexSrc = allTsx.map(([, source]) => source).join('\n')
  const decoded = decodeEscapes(built)
  const clientAttr = decoded.replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')
  const allSource = `${indexSrc}\n${overviewSrc}\n${modelSrc}`
  assert.equal(allSource.includes('我的记忆'), false, 'unified name 记忆 kept')
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(built), false, 'no iframe')

  // Single v3 page shell: PageShell + PageHeader + PageBody from shared UI.
  for (const component of [
    'PageShell',
    'PageHeader',
    'PageBody',
    'SideSheet',
    'SearchField',
    'Select',
    'Input',
    'TextArea',
    'Button',
    'IconButton',
    'Pressable',
    'Chip',
    'Banner',
    'EmptyState',
    'InfoHelp',
    'SkeletonRows',
  ]) {
    assert.ok(indexSrc.includes(component), `index uses shared component ${component}`)
  }
  assert.ok(overviewSrc.includes('StatsStrip') && overviewSrc.includes('NavRow'), 'overview uses shared StatsStrip + NavRow')
  assert.ok(overviewSrc.includes('type HeaderTab') && overviewSrc.includes('MEMORY_TABS'), 'shared HeaderTab tab config exported')
  for (const tab of ['overview', 'memories', 'proposals', 'traces', 'settings']) {
    assert.ok(overviewSrc.includes(`'data-nwm-tab': '${tab}'`), `top-level tab ${tab} carried by data-nwm-tab`)
  }
  assert.ok(indexSrc.includes('tabs={headerTabs}') && indexSrc.includes('<PageHeader'), 'PageHeader owns the unified mode-aware header')
  assert.ok(indexSrc.includes('memoryTabsForMode(uiMode, overviewModel.pending)'), 'header tabs derive from UI mode and pending count')
  assert.ok(indexSrc.includes('useGlobalUiMode()'), 'panel follows the workbench-wide UI mode preference')
  assert.equal(indexSrc.includes('useUiMode(uiModeStorageKey'), false, 'panel no longer reads a separate per-plugin mode key')
  assert.ok(indexSrc.includes('data-nwm-ui-mode={uiMode}'), 'root PageShell exposes the current UI mode')
  assert.ok(indexSrc.includes('UiModeSwitch') && indexSrc.includes('data-nwm-open-settings=""'), 'settings gear and shared mode switch are present')
  assert.ok(indexSrc.includes('title="记忆"'), 'page title is 记忆')
  assert.equal(indexSrc.includes('MemorySecondaryHeader'), false, 'old secondary header removed')
  assert.equal(indexSrc.includes('SelectField'), false, 'old SelectField removed in favour of shared Select')

  // No native form controls/buttons in page TSX (shared components or Pressable only).
  for (const [name, source] of [['index.tsx', indexOnly], ['overview.tsx', overviewSrc], ...allTsx]) {
    assert.equal(/<\s*(select|option|input|textarea|button)\b/.test(source), false, `${name} has no native select/option/input/textarea/button tags`)
  }
  // No raw colors in TSX/CSS and no legacy footer / custom header classes.
  const rawColor = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/
  for (const [name, source] of [['index.tsx', indexOnly], ['overview.tsx', overviewSrc], ...allTsx, ['panel.css', css]]) {
    assert.equal(rawColor.test(source), false, `${name} uses shared --wb-* tokens only (no raw hex/rgb/hsl)`)
  }
  for (const legacy of ['nwm-frame', 'nwm-footer', 'nwm-page-head', 'wb-header']) {
    assert.equal(`${indexSrc}\n${overviewSrc}\n${css}`.includes(legacy), false, `legacy ${legacy} removed from source/styles`)
  }

  // Overview: StatsStrip counters and NavRow category / updates rows keep their hooks.
  for (const hook of [
    'data-nwm-overview',
    "'data-nwm-stat': 'entries'",
    "'data-nwm-stat': 'pending'",
    "'data-nwm-stat': 'cases'",
    "'data-nwm-category': category.key",
    "'data-nwm-entry': 'updates'",
    'data-nwm-overview-empty',
  ]) {
    assert.ok(overviewSrc.includes(hook), `overview source carries ${hook}`)
  }
  assert.ok(overviewSrc.includes('model.caseStat.available'), 'case overview card is conditional on real marker support')
  assert.ok(overviewSrc.includes('data-nwm-action="setup-root"') && overviewSrc.includes('设置记忆位置'), 'unconfigured guide primary action kept')
  assert.ok(overviewSrc.includes('data-nwm-overview-error-state') && overviewSrc.includes('data-nwm-overview-retry'), 'error view kept')
  assert.ok(overviewSrc.includes('data-nwm-overview-loading') && overviewSrc.includes('Skeleton'), 'loading skeleton kept')
  assert.ok(indexSrc.includes('model={overviewModel}'), 'overview renders the derived model rather than literals')
  assert.ok(indexSrc.includes("event.key !== 'Escape'"), 'Escape handler present for setup/detail key handling')
  assert.ok(indexSrc.includes("'data-nwm-field': 'category'") && indexSrc.includes("'data-nwm-field': 'scope'") && indexSrc.includes("'data-nwm-field': 'status'"), 'toolbar Select triggers carry data-nwm-field hooks')
  assert.ok(indexSrc.includes("inputData={{ 'data-nwm-field': 'search' }}"), 'SearchField carries data-nwm-field=search')
  assert.ok(indexSrc.includes("{ value: 'uncategorized', label: '未分类' }"), 'uncategorized memories remain findable')
  assert.ok(indexSrc.includes('triggerData={{ \'data-nwm-field\': \'scope\' }}'), 'editor scope Select keeps data-nwm-field=scope')
  assert.ok(indexSrc.includes('data-nwm-action="new-memory"') && indexSrc.includes('data-nwm-action="setup-root"'), 'overview entry actions kept in the panel')
  assert.ok(indexSrc.includes('data-nwm-action="save-document"') && indexSrc.includes('<SideSheet'), 'create/edit uses SideSheet + save action')

  // Boss-prototype user flow: mode-aware first tab, scoped create button, simplified
  // confirmation cards, candidate-driven learning rows and expandable usage evidence.
  assert.ok(overviewSrc.includes('export function memoryDefaultTab') && overviewSrc.includes('export function memoryInitialTab'))
  assert.ok(indexSrc.includes('memoryInitialTab(uiMode, pendingIntent?.kind ?? null)'))
  assert.ok(indexSrc.includes("effectiveTab === 'overview' || (uiMode === 'developer' && effectiveTab === 'memories')"))
  assert.ok(indexSrc.includes('AI 建议记住的内容') && indexSrc.includes('为什么建议记住这条？'))
  assert.ok(indexSrc.includes("isUpdate ? '更新' : '新建'") && indexSrc.includes('确认记住') && indexSrc.includes('不保存'))
  assert.ok(indexSrc.includes('checked={settingsForm.autoPropose}') && indexSrc.includes('buildAutoProposeSettingsPayload'))
  assert.ok(indexSrc.includes('data-nwm-learning-activities=""') && indexSrc.includes('data-nwm-learning-state={activity.state}'))
  assert.ok(indexSrc.includes('aria-expanded={isOpen}') && indexSrc.includes('buildTurnUsageEvidence(turn)'))
  assert.equal(indexSrc.match(/<AutoSettingsFormView/g)?.length, 2, 'advanced and settings surfaces share AutoSettingsFormView')
  assert.ok(css.includes('.nwm-proposal__why') && css.includes('grid-template-columns: 100px minmax(0, 1fr) auto'))
  assert.ok(css.includes('@media (max-width: 620px)') && css.includes('.nwm-turn-detail'))

  // Existing features stay in their new tab locations.
  for (const retained of [
    'data-nwm-field="title"',
    'data-nwm-field="body"',
    'data-nwm-action="accept"',
    'data-nwm-action="reject"',
    '版本历史',
    'data-nwm-action="save-auto-settings"',
    'data-workbench-memory-auto',
    'data-nwm-action="lookup-binding"',
    'data-workbench-memory-panel',
    'data-workbench-memory-summary',
    'data-workbench-memory-toggle',
    'data-nwm-side-action="pause"',
    'data-nwm-side-control="aggregate"',
    'data-nwm-root-source',
    'data-nwm-secondary-back',
    "'data-nwm-open-settings': ''",
  ]) {
    assert.ok(indexSrc.includes(retained) || overviewSrc.includes(retained), `retained secondary feature: ${retained}`)
  }
  assert.ok(overviewSrc.includes('data-workbench-memory-panel') === false, 'root hook lives on the single MemoryPanel PageShell')
  assert.ok(indexSrc.includes('data-workbench-memory-panel=""'), 'root PageShell carries data-workbench-memory-panel')
  assert.ok(indexSrc.includes('PageBody') && indexSrc.includes('id={`nwm-panel-${effectiveTab}`}'), 'active panel id follows nwm-panel-<key>')
  // Overview source must not embed the sample figures from the design sketch.
  assert.equal(/\b48\b|\b26\b/.test(overviewSrc), false, 'no sample overview figures hardcoded')
  assert.ok(css.includes('.nwm-row') && css.includes('.nwm-detail') && css.includes('.nwm-workspace') && css.includes('@media (max-width: 960px)'), 'v3 responsive workspace CSS present')
  assert.ok(css.includes('var(--wb-accent)') && css.includes('var(--wb-active)'), 'selected row uses accent token + warm active background')
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'reduced motion handled')
  assert.equal(/(^|\n)\s*body\s*\{/.test(css), false, 'CSS stays scoped')
  assert.ok(indexSrc.includes('function MemoryBrainGlyph') && indexSrc.includes('data-nwm-brain'), 'composer memory status uses an inline brain SVG')
  assert.ok(indexSrc.includes('记忆已开启 · 点击暂停') && indexSrc.includes('记忆未连接 · 状态未知'), 'composer brain tooltip states whether memory is connected with concise copy')
  assert.ok(indexSrc.includes('<Tooltip label={tooltipLabel} side="top" delayMs={250} portal maxWidth={240}>') && indexSrc.includes('label="记忆未连接 · 状态未知"'), 'composer tooltip uses the native DSH Tooltip primitive')
  assert.equal(indexSrc.includes("title={tooltip}") || indexSrc.includes('title={finalTitle}') || indexSrc.includes('title={unknownTitle}'), false, 'composer avoids native browser title tooltips')
  assert.equal(indexSrc.includes('记忆：状态未知'), false, 'composer no longer renders the abrupt 记忆：状态未知 text')
  assert.ok(css.includes('.nwm-input__toggle') && css.includes('color: var(--wb-ok)') && css.includes('.nwm-input__toggle.is-error') && css.includes('var(--wb-danger)'), 'brain color maps connected=green and disconnected=red')

  for (const marker of [
    'data-workbench-memory-panel',
    'data-nwm-overview',
    'data-nwm-stat="entries"',
    'data-nwm-category',
    'data-nwm-entry="updates"',
    'data-nwm-tab="overview"',
    'data-nwm-tab="settings"',
    'data-nwm-field="search"',
    'data-nwm-action="new-memory"',
    '设置记忆位置',
    '未分类',
  ]) {
    assert.ok(clientAttr.includes(marker), `built client carries ${marker}`)
  }
  assert.equal(decoded.includes('我的记忆'), false, 'built client has no legacy name')
  assert.equal(decoded.includes('SelectField'), false, 'built client no longer references removed SelectField')
})
