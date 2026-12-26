import assert from 'node:assert/strict'
import test from 'node:test'
import { recheckTurnSources, resolveProductSources, resolveTurnScope, selectHistoryRefs } from '../../../server/workbench-v2/turn-scope.ts'
import { ISOLATED, NAMES, baseScope, confirmedItem, fixture, makeIndex, selectionOf } from './turn-scope-fixture.ts'
test('project A marker 甲-731 never appears in project B turn scope, product sources or history', async (t) => {
  const f = await fixture(t)
  const indexA = makeIndex(f.catalog, 'prj-a', 'prod-a-500', 'a')
  const indexB = makeIndex(f.catalog, 'prj-b', 'prod-b-350', 'b')
  const sourcesA = resolveProductSources({
    catalog: f.catalog, projectId: 'prj-a', productId: 'prod-a-500', index: indexA,
    isolation: ISOLATED, includeExcerpt: true, maxExcerptChars: 200,
  })
  const sourcesB = resolveProductSources({
    catalog: f.catalog, projectId: 'prj-b', productId: 'prod-b-350', index: indexB,
    isolation: ISOLATED, includeExcerpt: true, maxExcerptChars: 200,
  })
  assert.equal(sourcesA.ok, true, sourcesA.message)
  assert.equal(sourcesB.ok, true, sourcesB.message)
  assert.equal(JSON.stringify(sourcesA).includes('甲-731'), true)
  assert.equal(JSON.stringify(sourcesA).includes('乙-952'), false)
  assert.equal(JSON.stringify(sourcesB).includes('乙-952'), true)
  assert.equal(JSON.stringify(sourcesB).includes('甲-731'), false)
  assert.equal(sourcesB.artifacts.every((item) => item.status === 'accepted'), true)
  assert.equal(sourcesB.artifacts.find((item) => item.key === 'knowledge')?.source?.sourceId,
    confirmedItem(f.catalog, 'prj-b', NAMES.knowledge).sourceId)
  assert.notEqual(sourcesA.artifacts.find((item) => item.key === 'knowledge')?.source?.sourceId,
    sourcesB.artifacts.find((item) => item.key === 'knowledge')?.source?.sourceId)

  const historyA = selectHistoryRefs({ catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED })
  const historyB = selectHistoryRefs({ catalog: f.catalog, projectId: 'prj-b', isolation: ISOLATED })
  assert.equal(historyA.ok, true)
  assert.equal(historyB.ok, true)
  assert.equal(historyA.candidates[0]?.sourceId, confirmedItem(f.catalog, 'prj-a', NAMES.history).sourceId)
  assert.equal(historyB.candidates[0]?.sourceId, confirmedItem(f.catalog, 'prj-b', NAMES.history).sourceId)
  assert.equal(historyA.candidates[0]?.sourceId === historyB.candidates[0]?.sourceId, false)
  assert.equal(JSON.stringify(historyB).includes('甲-731'), false)

  const aHistorySelection = selectionOf('history', f.catalog, 'prj-a', NAMES.history)
  const bRecheck = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-b', isolation: ISOLATED, selections: [aHistorySelection], extract: true,
  })
  assert.equal(bRecheck.ok, false)
  assert.equal(bRecheck.historyRefs.length, 0)
  assert.equal(JSON.stringify(bRecheck).includes('甲-731'), false)

  const wrongProjectScope = resolveTurnScope(f.catalog, baseScope({
    sessionId: 'sess-b-page', projectId: 'prj-a', documentId: 'doc-b',
  }))
  assert.equal(wrongProjectScope.ok, false)
  if (!wrongProjectScope.ok) assert.equal(wrongProjectScope.code, 'SESSION_PROJECT_MISMATCH')
})

test('all three resolvers are side-effect free: zero model, media, send or write calls; no image action allowed', async (t) => {
  const f = await fixture(t)
  const index = makeIndex(f.catalog, 'prj-a', 'prod-qingbei-500', 'a')
  const scope = resolveTurnScope(f.catalog, baseScope())
  const sources = resolveProductSources({ catalog: f.catalog, projectId: 'prj-a', productId: 'prod-qingbei-500', index, isolation: ISOLATED })
  const history = selectHistoryRefs({ catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED })
  const rechecked = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [selectionOf('fact', f.catalog, 'prj-a', NAMES.knowledge, 'knowledge')], extract: true,
  })
  assert.equal(scope.ok, true)
  assert.equal(sources.ok, true)
  assert.equal(history.ok, true)
  assert.equal(rechecked.ok, true)
  for (const result of [sources, history, rechecked]) {
    assert.deepEqual(result.sideEffects, { modelCalls: 0, mediaCalls: 0, sends: 0, writes: 0 })
    assert.ok(result.limits.includes('no-auto-image'))
    assert.ok(result.limits.includes('no-model-send'))
  }
  if (scope.ok) {
    assert.deepEqual(scope.sideEffects, { modelCalls: 0, mediaCalls: 0, sends: 0, writes: 0 })
    assert.deepEqual(scope.media, { autoImage: false, autoVideo: false })
    assert.equal(scope.action?.skillName, 'no996-studio-posters-plan')
  }
  for (const actionId of ['posters:generate', 'product-images:plan', 'xiaohongshu:image']) {
    const result = resolveTurnScope(f.catalog, baseScope({ actionId }))
    assert.equal(result.ok, false, actionId)
  }
  const productImagesPlan = resolveTurnScope(f.catalog, baseScope({ actionId: 'product-images:plan' }))
  assert.equal(productImagesPlan.ok, false)
  if (!productImagesPlan.ok) assert.equal(productImagesPlan.code, 'ROLE_NOT_ALLOWED')
})
