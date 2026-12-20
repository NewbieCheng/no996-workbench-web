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
import { readFile } from 'node:fs/promises'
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

test('source and built client: overview-first landing, retained secondary hooks, no legacy name or iframe', async () => {
  const [indexSrc, overviewSrc, modelSrc, css, built] = await Promise.all([
    read('src/client/index.tsx'),
    read('src/client/overview.tsx'),
    read('src/client/overview-model.ts'),
    read('src/client/panel.css'),
    read('lib/client.js'),
  ])
  const decoded = decodeEscapes(built)
  const clientAttr = decoded.replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')
  const allSource = `${indexSrc}\n${overviewSrc}\n${modelSrc}`
  assert.equal(allSource.includes('我的记忆'), false, 'unified name 记忆 kept')
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(built), false, 'no iframe')

  for (const hook of [
    'data-nwm-overview',
    'data-nwm-stat="entries"',
    'data-nwm-stat="cases"',
    'data-nwm-stat="pending"',
    'data-nwm-category={category.key}',
    'data-nwm-entry="updates"',
    'data-nwm-action="new-memory"',
    'data-nwm-action="setup-root"',
    '设置记忆位置',
    'data-nwm-secondary-back',
  ]) {
    assert.ok(overviewSrc.includes(hook) || indexSrc.includes(hook), `source carries ${hook}`)
  }
  assert.ok(overviewSrc.includes('model.caseStat.available ?'), 'case overview card is conditional on real marker support')
  assert.ok(indexSrc.includes('model={overviewModel}'), 'overview renders the derived model rather than literals')
  assert.ok(indexSrc.includes("event.key !== 'Escape'"), 'Escape handler present for secondary/setup focus return')
  assert.ok(indexSrc.includes('dataField="category"'), 'category filter retained through shared SelectField (emits data-nwm-field="category")')
  assert.ok(indexSrc.includes("{ value: 'uncategorized', label: '未分类' }"), 'uncategorized memories remain findable')
  // Existing features stay in secondary screens.
  for (const retained of [
    'data-nwm-field="search"',
    'data-nwm-action="accept"',
    'data-nwm-action="reject"',
    '版本历史',
    'data-nwm-action="save-auto-settings"',
    'data-workbench-memory-auto',
    'data-nwm-action="lookup-binding"',
  ]) {
    assert.ok(indexSrc.includes(retained), `retained secondary feature: ${retained}`)
  }
  // Overview source must not embed the sample figures from the design sketch.
  assert.equal(/\b48\b|\b26\b/.test(overviewSrc), false, 'no sample overview figures hardcoded')
  assert.ok(css.includes('.nwm-frame--overview') && css.includes('@container') && css.includes('.nwm-ov-row'), 'overview responsive CSS present')
  assert.ok(css.includes('min-height: 60px'), 'row height follows compact ~60px rhythm')
  assert.equal(/(^|\n)\s*body\s*\{/.test(css), false, 'CSS stays scoped')

  for (const marker of ['data-nwm-overview', 'data-nwm-stat', 'data-nwm-category', 'data-nwm-entry="updates"', '设置记忆位置', '未分类']) {
    assert.ok(clientAttr.includes(marker), `built client carries ${marker}`)
  }
  assert.equal(decoded.includes('我的记忆'), false, 'built client has no legacy name')
})
