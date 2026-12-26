import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildVisualTargetDraftText,
  regionFromCorners,
  visualRegionLocation,
} from '../../../plugins/workbench-brand/src/client/studios/restored/visual-chat/target-draft.ts'

test('reverse drag normalizes to the same region and rejects taps', () => {
  assert.deepEqual(regionFromCorners({ x: 0.6, y: 0.7 }, { x: 0.2, y: 0.3 }), {
    x: 0.2, y: 0.3, width: 0.4, height: 0.4,
  })
  assert.equal(regionFromCorners({ x: 0.2, y: 0.3 }, { x: 0.205, y: 0.6 }), null)
  assert.equal(regionFromCorners({ x: Number.NaN, y: 0 }, { x: 0.5, y: 0.5 }), null)
  assert.equal(regionFromCorners({ x: 0.8, y: 0.2 }, { x: 1.1, y: 0.5 }), null)
})

test('visual location and draft text describe only a rectangle, not an upload', () => {
  const region = { x: 0.2, y: 0.1, width: 0.4, height: 0.25 }
  assert.equal(visualRegionLocation(region), '左起 20% · 上起 10% · 宽 40% · 高 25%')
  const text = buildVisualTargetDraftText({
    pageLabel: '营销海报',
    title: '春茶上新',
    versionLabel: '第 1 版',
    region,
  })
  assert.equal(
    text,
    '〔指哪改｜营销海报 · 春茶上新｜第 1 版｜左起 20% · 上起 10% · 宽 40% · 高 25%〕\n请只修改这里：',
  )
  assert.ok(!/截图已|已上传|蒙版/.test(text))
})

test('draft falls back cleanly and clamps display percentages', () => {
  const text = buildVisualTargetDraftText({
    pageLabel: '  ',
    title: '',
    versionLabel: '\n',
    region: { x: -0.2, y: 0.2, width: 1.4, height: 0.4 },
  })
  assert.match(text, /^〔指哪改｜创作 · 未命名作品｜当前画面｜左起 0% · 上起 20% · 宽 100% · 高 40%〕/)
})
