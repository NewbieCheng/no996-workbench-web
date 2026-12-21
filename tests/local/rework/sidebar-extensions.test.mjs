import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SIDEBAR_BUCKETS,
  createEmptyLayout,
  defaultBucketForEntry,
  isDynamicExtensionPanel,
  resolveGroupedPanels,
} from '../../../plugins/workbench-sidebar/src/client/model.ts'

test('audio-video, biz-review and extensions buckets default expanded in sidebar model', () => {
  const ext = SIDEBAR_BUCKETS.find((b) => b.id === 'extensions')
  const av = SIDEBAR_BUCKETS.find((b) => b.id === 'audio-video')
  const biz = SIDEBAR_BUCKETS.find((b) => b.id === 'biz-review')
  assert.ok(ext, 'extensions bucket must exist')
  assert.ok(av, 'audio-video bucket must exist')
  assert.ok(biz, 'biz-review bucket must exist')
  assert.equal(ext.defaultCollapsed, false)
  assert.equal(av.defaultCollapsed, false)
  assert.equal(biz.defaultCollapsed, false)
  const empty = createEmptyLayout()
  assert.equal(empty.collapsedBuckets.includes('extensions'), false)
  assert.equal(empty.collapsedBuckets.includes('audio-video'), false)
  assert.equal(empty.collapsedBuckets.includes('biz-review'), false)
})

test('dynamic third-party panels are classified into extensions ahead of built-in tools', () => {
  const video = { id: 'no996-openfilm', order: 21, label: '视频创作台' }
  const custom = { id: 'third-party-crm', order: 50, label: '客户看板' }
  const plugins = { id: 'plugins', order: 0, label: '插件' }
  const materials = { id: 'no996.studio.materials', order: 200, label: '采集与素材' }

  assert.equal(isDynamicExtensionPanel(video), true)
  assert.equal(isDynamicExtensionPanel(custom), true)
  assert.equal(isDynamicExtensionPanel(plugins), false)
  assert.equal(isDynamicExtensionPanel(materials), false)

  assert.equal(defaultBucketForEntry(video).bucket, 'extensions')
  const grouped = resolveGroupedPanels([plugins, materials, custom, video], createEmptyLayout())
  assert.deepEqual(
    grouped.extensions.map((item) => item.id),
    ['no996-openfilm', 'third-party-crm', 'no996.studio.materials', 'plugins'],
  )
})
