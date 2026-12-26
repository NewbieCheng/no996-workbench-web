import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  DEMO_LINGZHI_ASSET_PREFIX,
  DEMO_LINGZHI_DATASET_ID,
  demoGalleryAssets,
  normalizeDemoGallery,
  normalizeDemoConversations,
} from '../../../shared/demo-lingzhi.ts'
import { createStudioService } from '../../../server/panels/studio.ts'
import * as historyModel from '../../../plugins/workbench-brand/src/client/studios/restored/shared/history/model.ts'
import { shouldAutoSeedProductExamples } from '../../../plugins/workbench-brand/src/client/studios/restored/product-hub/seed-import.ts'

const pack = JSON.parse(await readFile(new URL('../../../demo-data/lingzhi-peptide/pack.json', import.meta.url), 'utf8'))

function runtimeGallery(work = pack.works[3]) {
  const attempts = new Map((work.output.attempts ?? []).map((attempt) => [attempt.id, attempt]))
  return {
    datasetId: DEMO_LINGZHI_DATASET_ID,
    datasetVersion: 1,
    sourceLabel: '用户提供的 Word 文档摘要 · 非真实 AI 生成',
    notice: pack.notice,
    works: [{
      workId: work.id,
      title: work.title,
      summary: work.summary,
      completeness: work.completeness,
      limitations: work.limitations,
      assets: pack.assets.filter((asset) => asset.role === 'output' && asset.workId === work.id).map((asset) => ({
        assetId: asset.id,
        caption: asset.caption,
        attemptLabel: attempts.get(asset.attemptId)?.label ?? '文档嵌入示例图',
        url: `${DEMO_LINGZHI_ASSET_PREFIX}${asset.id}.jpg`,
        width: asset.width,
        height: asset.height,
        bytes: asset.bytes,
        mediaType: 'image/jpeg',
      })),
      context: {
        conversationId: 'ctx-poster-selling-points',
        title: '简易上下文',
        disclosure: '派生上下文，不是原始会话。',
        originalSessionProvided: false,
        messages: [
          { role: 'user', text: '按这套建议生成海报。' },
          { role: 'assistant', text: '已生成 3 张候选。', assetIds: ['img-004', 'img-005', 'img-006'] },
        ],
      },
    }],
  }
}

test('demo gallery accepts only bounded document examples and separates provenance', () => {
  const raw = runtimeGallery()
  const gallery = normalizeDemoGallery(raw)
  assert.equal(gallery?.datasetId, 'lingzhi-peptide')
  assert.equal(demoGalleryAssets(gallery).length, 3)
  assert.equal(gallery.works[0].context.originalSessionProvided, false)
  assert.deepEqual(gallery.works[0].context.messages[1].assetIds, ['img-004', 'img-005', 'img-006'])

  const badUrl = runtimeGallery()
  badUrl.works[0].assets[0].url = 'https://example.com/a.jpg'
  assert.equal(demoGalleryAssets(normalizeDemoGallery(badUrl)).length, 2)

  const traversal = runtimeGallery()
  traversal.works[0].assets[0].url = `${DEMO_LINGZHI_ASSET_PREFIX}../../secret.jpg`
  assert.equal(demoGalleryAssets(normalizeDemoGallery(traversal)).length, 2)

  const badVersion = runtimeGallery()
  badVersion.datasetVersion = 2
  assert.equal(normalizeDemoGallery(badVersion), undefined)

  assert.equal(normalizeDemoGallery({ ...runtimeGallery(), datasetId: 'other' }), undefined)
})

test('history unambiguously labels imported demo data before generic manual/source labels', () => {
  const source = { demo: { datasetId: 'lingzhi-peptide', datasetVersion: 1, workId: 'work-x', label: '示例 · 文档导入' } }
  assert.equal(historyModel.sourceLabel(source), '示例 · 文档导入')
  assert.match(historyModel.provenanceSource(source), /非真实 AI 生成\/无回执/)
  assert.equal(historyModel.sourceLabel({ kind: 'manual' }), '手动保存')
})

test('product-context replay keeps derived messages but no session evidence', () => {
  const contexts = normalizeDemoConversations([
    {
      conversationId: 'ctx-product-knowledge', title: '产品知识母文档',
      disclosure: '派生演示上下文，不是原始会话。', originalSessionProvided: false,
      sessionId: 'must-not-survive', turnId: 'must-not-survive',
      messages: [{ role: 'user', text: '请整理产品资料。', sessionId: 'x' }, { role: 'assistant', text: '已整理说明。' }],
    },
  ])
  assert.equal(contexts.length, 1)
  assert.equal(contexts[0].originalSessionProvided, false)
  assert.equal('sessionId' in contexts[0], false)
  assert.equal('turnId' in contexts[0], false)
  assert.equal('sessionId' in contexts[0].messages[0], false)
})

test('auto-seeding examples yields to an imported draft hydrated in the same commit', () => {
  const remoteDraft = { name: '灵芝酪蛋白肽（演示）', sellingPoints: [], specs: '', price: '', certificates: '', masterDocRef: '', materialRefIds: [], seed: { seedId: 'demo-lingzhi-peptide' } }
  assert.equal(shouldAutoSeedProductExamples({ hostCount: 0, hasLedger: false, remoteDraft, localDrafts: {} }), false)
  assert.equal(shouldAutoSeedProductExamples({ hostCount: 0, hasLedger: false, remoteDraft: null, localDrafts: {} }), true)
})

test('Studio service stores demo source metadata and rejects malformed demo identity', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-demo-source-'))
  try {
    const service = createStudioService({ rootDir: root, layout: 'v2' })
    const saved = await service.saveVersion({
      pageId: 'posters', projectId: null, mutationId: 'test-demo-source-1', title: '示例',
      data: { demo: runtimeGallery() },
      source: { demo: { datasetId: 'lingzhi-peptide', datasetVersion: 1, workId: 'work-poster-selling-points', label: '示例 · 文档导入' } },
    })
    assert.equal(saved.history[0].source.demo.workId, 'work-poster-selling-points')
    assert.equal(saved.history[0].source.sessionId, undefined)
    await assert.rejects(service.saveVersion({
      pageId: 'posters', projectId: null, mutationId: 'test-demo-source-2', title: 'bad',
      data: {}, source: { demo: { datasetId: '../bad', datasetVersion: 1, workId: 'x', label: 'x' } },
    }), /格式无效/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('explicit importer fills real Studio output/history and is idempotent', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-demo-import-'))
  try {
    const script = join(process.cwd(), 'scripts', 'import-demo-lingzhi.mjs')
    const first = spawnSync(process.execPath, [script, '--root', root], { encoding: 'utf8' })
    assert.equal(first.status, 0, first.stderr)
    assert.equal(JSON.parse(first.stdout).added.length, 6)
    const service = createStudioService({ rootDir: root, layout: 'v2' })
    const product = await service.snapshot({ pageId: 'product-hub', projectId: null })
    const posters = await service.snapshot({ pageId: 'posters', projectId: null })
    assert.equal(product.history.length, 3)
    assert.equal(posters.history.length, 3)
    assert.equal(product.draft.source.demo.datasetId, 'lingzhi-peptide')
    assert.equal(product.draft.data.draftOwner, 'demo-lingzhi-peptide')
    assert.equal(product.draft.data.analysis.knowledge.meta.demo.datasetId, 'lingzhi-peptide')
    assert.equal(product.draft.data.analysis.knowledge.confirmed, false)
    assert.equal(product.draft.data.analysis.insights.confirmed, false)
    assert.equal(product.draft.data.analysis.sellingPointsConfirmed, false)
    assert.equal(product.draft.data.sellingPoints.length, 4)
    assert.equal(product.draft.data.demoContexts.length, 3)
    assert.equal(product.draft.data.demoContexts.every((item) => item.originalSessionProvided === false), true)
    assert.equal(product.draft.data.demoContexts.some((item) => 'sessionId' in item), false)
    assert.equal(product.draft.data.demoContexts.reduce((sum, item) => sum + item.messages.length, 0), 8)
    assert.equal(product.history.every((entry) => entry.source.demo.datasetId === 'lingzhi-peptide'), true)
    assert.equal(posters.history.every((entry) => entry.source.demo.datasetId === 'lingzhi-peptide'), true)

    const assets = demoGalleryAssets(posters.draft.data.demo)
    assert.equal(assets.length, 11)
    assert.equal(new Set(assets.map((asset) => asset.assetId)).size, 11)
    assert.equal(assets.every((asset) => asset.mediaType === 'image/jpeg' && asset.bytes > 100000), true)
    assert.equal(posters.draft.data.demo.works.length, 3)
    const usage = posters.draft.data.demo.works.find((work) => work.workId === 'work-poster-usage-scene')
    assert.equal(usage.context.messages.length, 6)
    assert.deepEqual(usage.context.messages[3].assetIds, ['img-010'])
    assert.deepEqual(usage.context.messages[5].assetIds, ['img-011', 'img-012', 'img-013'])
    assert.equal(posters.draft.data.results, undefined)
    for (const snapshot of [product, posters]) {
      for (const item of [snapshot.draft, ...snapshot.history]) {
        assert.ok(Buffer.byteLength(JSON.stringify(item.data), 'utf8') < 48 * 1024)
      }
    }
    const second = spawnSync(process.execPath, [script, '--root', root], { encoding: 'utf8' })
    assert.equal(second.status, 0, second.stderr)
    assert.match(second.stdout, /未重复写入/)
    assert.equal((await service.snapshot({ pageId: 'product-hub', projectId: null })).history.length, 3)
    assert.equal((await service.snapshot({ pageId: 'posters', projectId: null })).history.length, 3)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('importer refuses to overwrite a real user draft', async () => {
  const root = await mkdtemp(join(tmpdir(), 'no996-demo-guard-'))
  try {
    const service = createStudioService({ rootDir: root, layout: 'v2' })
    await service.saveDraft({
      pageId: 'product-hub', projectId: null, draftId: 'product-hub:current',
      expectedRevision: 0, mutationId: 'real-user-draft-1', title: '真实草稿', data: { name: '真实产品', sellingPoints: [] }, source: { kind: 'manual' },
    })
    const script = join(process.cwd(), 'scripts', 'import-demo-lingzhi.mjs')
    const result = spawnSync(process.execPath, [script, '--root', root], { encoding: 'utf8' })
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /非示例草稿/)
    const after = await service.snapshot({ pageId: 'product-hub', projectId: null })
    assert.equal(after.draft.title, '真实草稿')
    assert.equal(after.history.length, 0)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
