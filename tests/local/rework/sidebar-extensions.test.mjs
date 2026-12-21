import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SIDEBAR_BUCKETS,
  createEmptyLayout,
  defaultBucketForEntry,
  isDynamicExtensionPanel,
  resolveGroupedPanels,
} from '../../../plugins/workbench-sidebar/src/client/model.ts'

test('extensions bucket defaults expanded in sidebar model', () => {
  const ext = SIDEBAR_BUCKETS.find((b) => b.id === 'extensions')
  assert.ok(ext, 'extensions bucket must exist')
  assert.equal(ext.defaultCollapsed, false)
  const empty = createEmptyLayout()
  assert.equal(empty.collapsedBuckets.includes('extensions'), false)
  assert.equal(empty.collapsedBuckets.includes('audio-video'), true)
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
