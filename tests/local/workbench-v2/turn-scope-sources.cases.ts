import assert from 'node:assert/strict'
import test from 'node:test'
import { removeProjectGrant } from '../../../server/workbench-v2/grants.ts'
import { resolveProductSources, type ProductIndexSnapshot } from '../../../server/workbench-v2/turn-scope.ts'
import { ISOLATED, NAMES, fixture, makeIndex, rawSourceRef, sourceRef } from './turn-scope-fixture.ts'
test('resolveProductSources accepts three confirmed artifacts in semantic order and traces source/version/archive', async (t) => {
  const f = await fixture(t)
  const index = makeIndex(f.catalog, 'prj-a', 'prod-qingbei-500', 'a')
  const result = resolveProductSources({
    catalog: f.catalog, projectId: 'prj-a', productId: 'prod-qingbei-500', index,
    isolation: ISOLATED, includeExcerpt: true, maxExcerptChars: 40,
  })
  assert.equal(result.ok, true, result.message)
  assert.equal(result.allowed, true)
  assert.equal(result.code, 'PRODUCT_SOURCES_READY')
  assert.equal(result.stop, 'none')
  assert.deepEqual(result.artifacts.map((item) => item.key), ['knowledge', 'insights', 'points'])
  assert.deepEqual(result.artifacts.map((item) => item.title), [
    '产品知识母文档', '产品用户洞察确认卡', '核心卖点确认卡',
  ])
  assert.equal(result.sources.length, 3)
  assert.equal(result.missing.length, 0)
  assert.equal(result.product?.productId, 'prod-qingbei-500')
  assert.equal(result.product?.name, '青杯 500ml')
  assert.equal(result.permissionVersion?.startsWith('pv_'), true)
  assert.equal(result.isolation?.isolated, true)
  assert.equal(JSON.stringify(result).includes(f.root), false)
  for (const item of result.artifacts) {
    assert.equal(item.status, 'accepted')
    assert.ok(item.source)
    assert.equal(item.source?.grantId, f.grants.a)
    assert.equal(item.source?.grantVersion, 1)
    assert.equal(item.source?.projectId, undefined)
    assert.equal(item.untrustedContent, true)
  }
  const knowledge = result.artifacts.find((item) => item.key === 'knowledge')
  assert.ok(knowledge)
  assert.equal(knowledge.excerptTruncated, true)
  assert.ok((knowledge.excerpt?.length ?? 0) <= 40)
  assert.equal(knowledge.excerpt?.includes('FACT_KNOWLEDGE_TAIL_SECRET'), false)
  assert.equal(knowledge.archive.claimed, true)
  assert.equal(knowledge.archive.verified, true)
  assert.equal(knowledge.archive.libraryId, 'lib-a')
  assert.equal(knowledge.archive.revision, 1)
  const points = result.artifacts.find((item) => item.key === 'points')
  assert.equal(points?.upstream.knowledge, 'v1')
  assert.equal(points?.upstream.insights, 'v2')
  assert.equal(points?.archive.claimed, false)
  assert.equal(points?.archive.verified, false)

  const metadataOnly = resolveProductSources({
    catalog: f.catalog, projectId: 'prj-a', productId: 'prod-qingbei-500', index, isolation: ISOLATED,
  })
  assert.equal(metadataOnly.ok, true)
  assert.equal(metadataOnly.artifacts.every((item) => item.excerpt === null && item.excerptTruncated === false), true)
})

test('resolveProductSources fails closed for missing/unconfirmed/stale/wrong-product/upstream/source/archive problems', async (t) => {
  const f = await fixture(t)
  const base = makeIndex(f.catalog, 'prj-a', 'prod-qingbei-500', 'a')
  const call = (index: ProductIndexSnapshot, extra: { productId?: string; isolation?: typeof ISOLATED | { verified: false } } = {}) =>
    resolveProductSources({
      catalog: f.catalog, projectId: 'prj-a', productId: extra.productId ?? 'prod-qingbei-500', index,
      isolation: extra.isolation ?? ISOLATED,
    })
  const blockedCodes = (result: ReturnType<typeof resolveProductSources>) =>
    Object.fromEntries(result.artifacts.map((item) => [item.key, item.code]))

  const wrongProduct = call(base, { productId: 'prod-missing' })
  assert.equal(wrongProduct.ok, false)
  assert.equal(wrongProduct.code, 'PRODUCT_NOT_FOUND')

  const wrongScope = call({ ...base, projectId: 'prj-b' })
  assert.equal(wrongScope.code, 'INDEX_SCOPE_MISMATCH')

  const wrongProductOwner = structuredClone(base)
  wrongProductOwner.products[0] = { ...wrongProductOwner.products[0], projectId: 'prj-b' }
  assert.equal(call(wrongProductOwner).code, 'PRODUCT_OWNERSHIP_MISMATCH')

  const missing = structuredClone(base)
  missing.artifacts = missing.artifacts.filter((item) => item.key !== 'insights')
  const missingResult = call(missing)
  assert.equal(missingResult.ok, false)
  assert.equal(missingResult.code, 'PRODUCT_SOURCES_INCOMPLETE')
  assert.equal(missingResult.stop, '补齐或重选')
  assert.deepEqual(blockedCodes(missingResult), {
    knowledge: null, insights: 'ARTIFACT_MISSING', points: 'UPSTREAM_NOT_CONFIRMED',
  })
  assert.deepEqual(missingResult.missing.map((item) => item.key), ['insights', 'points'])
  assert.equal(missingResult.sources.length, 1)

  const duplicate = structuredClone(base)
  duplicate.artifacts.push({ ...duplicate.artifacts.find((item) => item.key === 'knowledge')! })
  const duplicateResult = call(duplicate)
  assert.equal(duplicateResult.ok, false)
  assert.equal(blockedCodes(duplicateResult).knowledge, 'ARTIFACT_DUPLICATE')
  assert.equal(duplicateResult.sources.length, 0)

  const unconfirmed = structuredClone(base)
  unconfirmed.artifacts = unconfirmed.artifacts.map((item) => item.key === 'knowledge' ? { ...item, confirmed: false } : item)
  const unconfirmedResult = call(unconfirmed)
  assert.equal(unconfirmedResult.ok, false)
  assert.deepEqual(blockedCodes(unconfirmedResult), {
    knowledge: 'ARTIFACT_NOT_CONFIRMED', insights: 'UPSTREAM_NOT_CONFIRMED', points: 'UPSTREAM_NOT_CONFIRMED',
  })
  assert.equal(unconfirmedResult.sources.length, 0)

  const stale = structuredClone(base)
  stale.artifacts = stale.artifacts.map((item) => item.key === 'points' ? { ...item, stale: true } : item)
  const staleResult = call(stale)
  assert.equal(staleResult.ok, false)
  assert.equal(blockedCodes(staleResult).points, 'ARTIFACT_STALE')
  assert.deepEqual(staleResult.sources.map((item) => item.key), ['knowledge', 'insights'])

  const wrongUpstream = structuredClone(base)
  wrongUpstream.artifacts = wrongUpstream.artifacts.map((item) => item.key === 'points' ? { ...item, upstream: { knowledge: 'v1', insights: 'v1' } } : item)
  const wrongUpstreamResult = call(wrongUpstream)
  assert.equal(wrongUpstreamResult.ok, false)
  assert.equal(blockedCodes(wrongUpstreamResult).points, 'UPSTREAM_VERSION_MISMATCH')

  const unindexed = structuredClone(base)
  const draftSource = rawSourceRef(f.catalog, 'prj-a', NAMES.draft)
  unindexed.artifacts = unindexed.artifacts.map((item) => item.key === 'knowledge' ? { ...item, source: draftSource } : item)
  const unindexedResult = call(unindexed)
  assert.equal(unindexedResult.ok, false)
  assert.equal(blockedCodes(unindexedResult).knowledge, 'SOURCE_NOT_CONFIRMED')
  assert.equal(unindexedResult.sources.length, 0)

  const wrongVersion = structuredClone(base)
  wrongVersion.artifacts = wrongVersion.artifacts.map((item) => item.key === 'knowledge' && item.source ? { ...item, source: { ...item.source, version: 'sha256:old' } } : item)
  const wrongVersionResult = call(wrongVersion)
  assert.equal(wrongVersionResult.ok, false)
  assert.equal(blockedCodes(wrongVersionResult).knowledge, 'SOURCE_VERSION_MISMATCH')

  const wrongGrantVersion = structuredClone(base)
  wrongGrantVersion.artifacts = wrongGrantVersion.artifacts.map((item) => item.key === 'knowledge' && item.source ? { ...item, source: { ...item.source, grantVersion: 99 } } : item)
  const wrongGrantVersionResult = call(wrongGrantVersion)
  assert.equal(wrongGrantVersionResult.ok, false)
  assert.equal(blockedCodes(wrongGrantVersionResult).knowledge, 'GRANT_VERSION_CHANGED')

  const otherProjectSource = structuredClone(base)
  otherProjectSource.artifacts = otherProjectSource.artifacts.map((item) => item.key === 'knowledge'
    ? { ...item, source: sourceRef(f.catalog, 'prj-b', NAMES.knowledge) } : item)
  const otherProjectResult = call(otherProjectSource)
  assert.equal(otherProjectResult.ok, false)
  assert.equal(blockedCodes(otherProjectResult).knowledge, 'SOURCE_NOT_CONFIRMED')
  assert.equal(JSON.stringify(otherProjectResult).includes('乙-952'), false)

  const wrongOwner = structuredClone(base)
  wrongOwner.artifacts = wrongOwner.artifacts.map((item) => item.key === 'knowledge' ? { ...item, productId: 'prod-other' } : item)
  const wrongOwnerResult = call(wrongOwner)
  assert.equal(wrongOwnerResult.ok, false)
  assert.equal(blockedCodes(wrongOwnerResult).knowledge, 'ARTIFACT_OWNERSHIP_MISMATCH')

  const badReceipt = structuredClone(base)
  badReceipt.artifacts = badReceipt.artifacts.map((item) => item.key === 'knowledge' && item.archive
    ? { ...item, archive: { ...item.archive, receipt: { ...item.archive.receipt!, verified: false } } } : item)
  const badReceiptResult = call(badReceipt)
  assert.equal(badReceiptResult.ok, false)
  assert.equal(blockedCodes(badReceiptResult).knowledge, 'ARCHIVE_RECEIPT_INVALID')
  assert.equal(badReceiptResult.artifacts.find((item) => item.key === 'knowledge')?.archive.verified, false)

  const isolationUnverified = call(base, { isolation: { verified: false } })
  assert.equal(isolationUnverified.ok, false)
  assert.equal(isolationUnverified.code, 'ISOLATION_UNVERIFIED')
  assert.equal(isolationUnverified.sources.length, 0)

  const revoked = removeProjectGrant({ catalog: f.catalog, projectId: 'prj-a', grantId: f.grants.a, isolation: ISOLATED })
  assert.equal(revoked.ok, true)
  const afterRevoke = call(base)
  assert.equal(afterRevoke.ok, false)
  assert.equal(afterRevoke.sources.length, 0)
  assert.equal(blockedCodes(afterRevoke).knowledge, 'SOURCE_NOT_CONFIRMED')
  assert.equal(JSON.stringify(afterRevoke).includes('FACT_KNOWLEDGE_HEAD'), false)
})

