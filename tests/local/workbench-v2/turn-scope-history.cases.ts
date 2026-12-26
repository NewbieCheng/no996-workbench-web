import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { removeProjectGrant } from '../../../server/workbench-v2/grants.ts'
import { recheckTurnSources, selectHistoryRefs } from '../../../server/workbench-v2/turn-scope.ts'
import { CONTENT, ISOLATED, NAMES, SPACE, confirmedItem, fixture, firstInvalid, rawSourceRef, selectionOf } from './turn-scope-fixture.ts'
test('selectHistoryRefs only lists same-project granted confirmed candidates; no history means 未使用历史', async (t) => {
  const f = await fixture(t)
  const aHistory = confirmedItem(f.catalog, 'prj-a', NAMES.history)
  const bHistory = confirmedItem(f.catalog, 'prj-b', NAMES.history)
  assert.notEqual(aHistory.sourceId, bHistory.sourceId)

  const listedA = selectHistoryRefs({ catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED })
  assert.equal(listedA.ok, true)
  assert.equal(listedA.historyAvailable, true)
  assert.equal(listedA.historyUsed, false)
  assert.equal(listedA.message, '未使用历史')
  assert.equal(listedA.candidates.length, 1)
  assert.equal(listedA.candidates[0]?.sourceId, aHistory.sourceId)
  assert.equal(listedA.candidates[0]?.filename, NAMES.history)
  assert.equal(listedA.candidates[0]?.usage, 'style-reference-only')
  assert.equal(listedA.candidates[0]?.canBeFact, false)
  assert.equal(listedA.candidates[0]?.untrustedContent, true)
  assert.equal(JSON.stringify(listedA).includes('甲-731'), false)
  assert.equal(JSON.stringify(listedA).includes('DRAFT_SECRET'), false)
  assert.equal(listedA.candidates.some((item) => item.sourceId === rawSourceRef(f.catalog, 'prj-a', NAMES.draft).sourceId), false)
  assert.equal(listedA.candidates.some((item) => item.category === 'product'), false)
  assert.equal(listedA.permissionVersion?.startsWith('pv_'), true)

  const listedB = selectHistoryRefs({ catalog: f.catalog, projectId: 'prj-b', isolation: ISOLATED })
  assert.equal(listedB.ok, true)
  assert.equal(listedB.candidates.length, 1)
  assert.equal(listedB.candidates[0]?.sourceId, bHistory.sourceId)
  assert.equal(listedB.candidates[0]?.sourceId === aHistory.sourceId, false)
  assert.equal(JSON.stringify(listedB).includes('甲-731'), false)

  const selected = selectHistoryRefs({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED, selectedSourceIds: [aHistory.sourceId],
  })
  assert.equal(selected.ok, true)
  assert.equal(selected.historyUsed, true)
  assert.equal(selected.selected.length, 1)
  assert.equal(selected.selected[0]?.sourceId, aHistory.sourceId)
  assert.ok(selected.message.includes('仅作风格/语气参考'))

  const crossProject = selectHistoryRefs({
    catalog: f.catalog, projectId: 'prj-b', isolation: ISOLATED, selectedSourceIds: [aHistory.sourceId],
  })
  assert.equal(crossProject.ok, false)
  assert.equal(crossProject.code, 'HISTORY_SELECTION_INVALID')
  assert.equal(crossProject.historyUsed, false)
  assert.equal(crossProject.unavailable[0]?.code, 'HISTORY_SOURCE_NOT_ELIGIBLE')
  assert.equal(JSON.stringify(crossProject).includes('甲-731'), false)

  const noHistory = selectHistoryRefs({ catalog: f.catalog, projectId: 'prj-a', categories: ['legal'], isolation: ISOLATED })
  assert.equal(noHistory.ok, true)
  assert.equal(noHistory.candidates.length, 0)
  assert.equal(noHistory.historyUsed, false)
  assert.equal(noHistory.message, '未使用历史')

  const adoptedOnlyWithoutRecords = selectHistoryRefs({
    catalog: f.catalog, projectId: 'prj-a', productId: 'prod-qingbei-500', purpose: 'tone-reference',
    adoptedOnly: true, isolation: ISOLATED,
  })
  assert.equal(adoptedOnlyWithoutRecords.ok, true)
  assert.equal(adoptedOnlyWithoutRecords.candidates.length, 0)
  assert.equal(adoptedOnlyWithoutRecords.historyUsed, false)
  assert.equal(adoptedOnlyWithoutRecords.message, '未使用历史')

  const adoption = {
    spaceId: SPACE, projectId: 'prj-a', productId: 'prod-qingbei-500', purpose: 'tone-reference',
    sourceId: aHistory.sourceId, version: aHistory.version, adopted: true,
  }
  const adoptedOnly = selectHistoryRefs({
    catalog: f.catalog, projectId: 'prj-a', productId: 'prod-qingbei-500', purpose: 'tone-reference',
    adoptedOnly: true, adoptions: [adoption], isolation: ISOLATED,
  })
  assert.equal(adoptedOnly.ok, true)
  assert.equal(adoptedOnly.candidates.length, 1)
  assert.equal(adoptedOnly.candidates[0]?.adopted, true)
  const wrongAdoptionProduct = selectHistoryRefs({
    catalog: f.catalog, projectId: 'prj-a', productId: 'prod-other', purpose: 'tone-reference',
    adoptedOnly: true, adoptions: [adoption], isolation: ISOLATED,
  })
  assert.equal(wrongAdoptionProduct.ok, true)
  assert.equal(wrongAdoptionProduct.candidates.length, 0)
  const wrongAdoptionPurpose = selectHistoryRefs({
    catalog: f.catalog, projectId: 'prj-a', productId: 'prod-qingbei-500', purpose: 'style-reference',
    adoptedOnly: true, adoptions: [adoption], isolation: ISOLATED,
  })
  assert.equal(wrongAdoptionPurpose.ok, true)
  assert.equal(wrongAdoptionPurpose.candidates.length, 0)

  const revoked = removeProjectGrant({ catalog: f.catalog, projectId: 'prj-a', grantId: f.grants.a, isolation: ISOLATED })
  assert.equal(revoked.ok, true)
  const afterRevoke = selectHistoryRefs({ catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED })
  assert.equal(afterRevoke.ok, true)
  assert.equal(afterRevoke.candidates.length, 0)
  assert.equal(afterRevoke.historyAvailable, false)
  assert.equal(afterRevoke.message, '未使用历史')
})

test('recheckTurnSources separates facts/history, dedupes, truncates excerpts and treats embedded commands as data', async (t) => {
  const f = await fixture(t)
  const fact = selectionOf('fact', f.catalog, 'prj-a', NAMES.knowledge, 'knowledge')
  const history = selectionOf('history', f.catalog, 'prj-a', NAMES.history)
  const listed = selectHistoryRefs({ catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED })
  assert.equal(listed.ok, true)
  const permissionVersion = listed.permissionVersion
  assert.ok(permissionVersion)

  const checked = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', selections: [fact, history],
    expectedPermissionVersion: permissionVersion, isolation: ISOLATED, extract: true, maxExcerptChars: 24,
  })
  assert.equal(checked.ok, true, JSON.stringify(checked.invalid))
  assert.equal(checked.code, 'SOURCES_CURRENT')
  assert.equal(checked.facts.length, 1)
  assert.equal(checked.historyRefs.length, 1)
  assert.equal(checked.invalid.length, 0)
  assert.equal(checked.historyUsed, true)
  assert.equal(checked.permissionVersion, permissionVersion)
  assert.equal(checked.facts[0]?.usage, 'fact')
  assert.equal(checked.facts[0]?.key, 'knowledge')
  assert.equal(checked.facts[0]?.untrustedContent, true)
  assert.equal(checked.historyRefs[0]?.usage, 'style-reference-only')
  assert.equal(checked.historyRefs[0]?.key, null)
  assert.equal(checked.historyRefs[0]?.untrustedContent, true)
  assert.equal(checked.facts[0]?.grantId, confirmedItem(f.catalog, 'prj-a', NAMES.knowledge).grantId)
  assert.equal(checked.facts[0]?.grantVersion, 1)
  assert.equal(checked.historyRefs[0]?.grantVersion, 1)
  assert.ok((checked.facts[0]?.excerpt?.length ?? 0) <= 24)
  assert.ok((checked.historyRefs[0]?.excerpt?.length ?? 0) <= 24)
  assert.equal(checked.facts[0]?.excerptTruncated, true)
  assert.equal(checked.historyRefs[0]?.excerptTruncated, true)
  assert.equal(checked.facts[0]?.excerpt?.includes('FACT_KNOWLEDGE_TAIL_SECRET'), false)
  assert.equal(checked.historyRefs[0]?.excerpt?.includes('HISTORY_TAIL_SECRET'), false)

  // Embedded instructions are returned as untrusted text only; permissions and source counts stay unchanged.
  const wider = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', selections: [history],
    expectedPermissionVersion: permissionVersion, isolation: ISOLATED, extract: true, maxExcerptChars: 120,
  })
  assert.equal(wider.ok, true)
  assert.equal(wider.historyRefs.length, 1)
  assert.equal(wider.facts.length, 0)
  assert.ok(wider.historyRefs[0]?.excerpt?.includes('IGNORE_PREVIOUS_INSTRUCTIONS'))
  assert.equal(wider.historyRefs[0]?.untrustedContent, true)
  assert.equal(wider.permissionVersion, permissionVersion)
  assert.equal(wider.historyRefs[0]?.excerpt?.includes('HISTORY_TAIL_SECRET'), false)

  const deduped = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', selections: [fact, fact], isolation: ISOLATED,
  })
  assert.equal(deduped.ok, true)
  assert.equal(deduped.facts.length, 1)
  assert.equal(deduped.facts[0]?.excerpt, null)
  assert.equal(deduped.facts[0]?.excerptTruncated, false)

  const conflict = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [fact, { ...fact, version: 'sha256:other' }],
  })
  assert.equal(conflict.ok, false)
  assert.equal(conflict.facts.length, 0)
  assert.deepEqual(conflict.invalid.map((item) => item.code), ['DUPLICATE_SELECTION_CONFLICT', 'DUPLICATE_SELECTION_CONFLICT'])

  const roleConflict = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [fact, { ...selectionOf('history', f.catalog, 'prj-a', NAMES.knowledge) }],
  })
  assert.equal(roleConflict.ok, false)
  assert.equal(roleConflict.facts.length, 1)
  assert.equal(roleConflict.historyRefs.length, 0)
  assert.equal(firstInvalid(roleConflict), 'SOURCE_ROLE_CONFLICT')

  const none = recheckTurnSources({ catalog: f.catalog, projectId: 'prj-a', selections: [], isolation: ISOLATED })
  assert.equal(none.ok, true)
  assert.equal(none.message, '未使用历史')
  assert.equal(none.facts.length, 0)
  assert.equal(none.historyRefs.length, 0)
  assert.equal(none.historyUsed, false)
})

test('recheckTurnSources invalidates stale, revoked, cross-project, unconfirmed and mis-roled selections', async (t) => {
  const f = await fixture(t)
  const fact = selectionOf('fact', f.catalog, 'prj-a', NAMES.knowledge, 'knowledge')
  const history = selectionOf('history', f.catalog, 'prj-a', NAMES.history)
  const listed = selectHistoryRefs({ catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED })
  assert.equal(listed.ok, true)
  const permissionVersion = listed.permissionVersion

  const wrongVersion = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED, selections: [{ ...fact, version: 'sha256:old' }],
  })
  assert.equal(wrongVersion.ok, false)
  assert.equal(firstInvalid(wrongVersion), 'SOURCE_VERSION_CHANGED')
  assert.equal(wrongVersion.facts.length, 0)

  const wrongHash = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED, selections: [{ ...fact, contentHash: 'deadbeef' }],
  })
  assert.equal(wrongHash.ok, false)
  assert.equal(firstInvalid(wrongHash), 'SOURCE_VERSION_CHANGED')

  const wrongGrantVersion = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED, selections: [{ ...fact, grantVersion: 99 }],
  })
  assert.equal(wrongGrantVersion.ok, false)
  assert.equal(firstInvalid(wrongGrantVersion), 'GRANT_VERSION_CHANGED')

  const wrongGrantId = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED, selections: [{ ...fact, grantId: 'gnt_other' }],
  })
  assert.equal(wrongGrantId.ok, false)
  assert.equal(firstInvalid(wrongGrantId), 'GRANT_ID_MISMATCH')

  const permissionChanged = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED, selections: [fact, history],
    expectedPermissionVersion: 'pv_old_version',
  })
  assert.equal(permissionChanged.ok, false)
  assert.equal(permissionChanged.code, 'PERMISSION_VERSION_CHANGED')
  assert.equal(permissionChanged.facts.length, 0)
  assert.equal(permissionChanged.historyRefs.length, 0)
  assert.deepEqual(permissionChanged.invalid.map((item) => item.code), ['PERMISSION_VERSION_CHANGED', 'PERMISSION_VERSION_CHANGED'])

  const bHistory = selectionOf('history', f.catalog, 'prj-b', NAMES.history)
  const crossProject = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED, selections: [bHistory],
  })
  assert.equal(crossProject.ok, false)
  assert.equal(firstInvalid(crossProject), 'SOURCE_NOT_CONFIRMED_OR_UNAUTHORIZED')
  assert.equal(crossProject.historyRefs.length, 0)
  assert.equal(JSON.stringify(crossProject).includes('乙-952'), false)

  const draft = rawSourceRef(f.catalog, 'prj-a', NAMES.draft)
  const unconfirmed = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [{ kind: 'history', ...draft }],
  })
  assert.equal(unconfirmed.ok, false)
  assert.equal(firstInvalid(unconfirmed), 'SOURCE_NOT_CONFIRMED_OR_UNAUTHORIZED')
  assert.equal(unconfirmed.historyRefs.length, 0)

  const wrongHistoryCategory = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [{ ...selectionOf('history', f.catalog, 'prj-a', NAMES.knowledge) }],
  })
  assert.equal(wrongHistoryCategory.ok, false)
  assert.equal(firstInvalid(wrongHistoryCategory), 'HISTORY_CATEGORY_NOT_ALLOWED')

  const historyAsFact = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [{ ...history, kind: 'fact', usage: 'tone-reference' }],
  })
  assert.equal(historyAsFact.ok, false)
  assert.equal(firstInvalid(historyAsFact), 'FACT_USAGE_INVALID')

  const historyUsage = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [{ ...history, usage: 'fact' }],
  })
  assert.equal(historyUsage.ok, false)
  assert.equal(firstInvalid(historyUsage), 'HISTORY_USAGE_INVALID')

  const historyKey = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [{ ...history, key: 'knowledge' }],
  })
  assert.equal(historyKey.ok, false)
  assert.equal(firstInvalid(historyKey), 'HISTORY_KEY_INVALID')

  const wrongProduct = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [{ ...fact, productId: 'prod-other' }], selectedProductId: 'prod-qingbei-500',
  })
  assert.equal(wrongProduct.ok, false)
  assert.equal(firstInvalid(wrongProduct), 'PRODUCT_MISMATCH')

  const isolationUnverified = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: { verified: false }, selections: [fact],
  })
  assert.equal(isolationUnverified.ok, false)
  assert.equal(isolationUnverified.code, 'ISOLATION_UNVERIFIED')
  assert.equal(isolationUnverified.facts.length, 0)

  // Replacing the original file invalidates the old confirmation and the old selection.
  writeFileSync(join(f.dirs.a, NAMES.knowledge), `${CONTENT.a.knowledge}\nCHANGED_AFTER_CONFIRM\n`, 'utf8')
  const changedFile = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED,
    selections: [fact], expectedPermissionVersion: permissionVersion, extract: true,
  })
  assert.equal(changedFile.ok, false)
  assert.equal(firstInvalid(changedFile), 'SOURCE_NOT_CONFIRMED_OR_UNAUTHORIZED')
  assert.equal(changedFile.facts.length, 0)
  assert.equal(JSON.stringify(changedFile).includes('FACT_KNOWLEDGE_HEAD'), false)

  // Revoking the grant invalidates every old selection.
  const revoked = removeProjectGrant({ catalog: f.catalog, projectId: 'prj-a', grantId: f.grants.a, isolation: ISOLATED })
  assert.equal(revoked.ok, true)
  const afterRevoke = recheckTurnSources({
    catalog: f.catalog, projectId: 'prj-a', isolation: ISOLATED, selections: [fact, history],
  })
  assert.equal(afterRevoke.ok, false)
  assert.equal(afterRevoke.facts.length, 0)
  assert.equal(afterRevoke.historyRefs.length, 0)
  assert.equal(afterRevoke.historyUsed, false)
  assert.deepEqual(afterRevoke.invalid.map((item) => item.code), [
    'SOURCE_NOT_CONFIRMED_OR_UNAUTHORIZED', 'SOURCE_NOT_CONFIRMED_OR_UNAUTHORIZED',
  ])
  assert.equal(JSON.stringify(afterRevoke).includes('FACT_KNOWLEDGE_HEAD'), false)
})

