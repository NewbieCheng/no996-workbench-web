import assert from 'node:assert/strict'
import test from 'node:test'
import {
  SELECTION_LIMITS,
  STUDIO_SELECTION_SCHEMA,
  clientPointToNormalized,
  clientPointToWork,
  computeSafeCropBounds,
  createElementSelection,
  createPenSelection,
  createRegionSelection,
  createTextRangeSelection,
  digestText,
  frameMarkPolicy,
  normalizeCropQuality,
  parseSelectionRef,
  resolveCropBounds,
  revalidateSelection,
  validateCropArtifact,
  type CreatePenSelectionInput,
  type CreateRegionSelectionInput,
  type StudioAssetIdentity,
  type StudioFrameSelectionRef,
  type StudioPointer,
  type StudioSelectionIdentity,
  type StudioSurfaceGeometry,
} from '../../../shared/studio-selection.ts'

// 所有 ID、文案、指针与资产均为合成数据；不读取 DOM、网络、真实文件或用户数据。

const IDENTITY: StudioSelectionIdentity = {
  documentId: 'doc-poster-1',
  baseRevision: 7,
  versionId: 'ver-7',
  sessionId: 'sess-main-1',
  bindingVersion: 2,
  targetId: 'target-main',
}

const ASSET: StudioAssetIdentity = {
  assetRef: 'asset:poster/spring-tea/base.png',
  assetHash: 'sha256:1111111111111111111111111111111111111111111111111111111111111111',
  width: 1000,
  height: 800,
}

const BASE_GEOMETRY: StudioSurfaceGeometry = {
  workWidth: 1000,
  workHeight: 800,
  viewport: { left: 0, top: 0, width: 1000, height: 800 },
}

function approx(actual: number, expected: number, tolerance = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${actual} ≈ ${expected} (±${tolerance})`)
}

function mustOk<T>(result: { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: { code: string; message: string } }): T {
  assert.equal(result.ok, true, result.ok ? '' : `${result.error.code}: ${result.error.message}`)
  return (result as { readonly ok: true; readonly value: T }).value
}

function mustFail(result: { readonly ok: boolean; readonly error?: { readonly code: string } }, code: string): void {
  assert.equal(result.ok, false, `expected failure ${code}`)
  assert.equal((result as { readonly error: { readonly code: string } }).error.code, code)
}

function pointer(clientX: number, clientY: number): StudioPointer {
  return { clientX, clientY }
}

/* -------------------------------------------------------------------------- */

test('元素点选：稳定节点字段 + 原文长度与摘要，输出可序列化引用', () => {
  const text = '春茶上新，清爽上市'
  const ref = mustOk(createElementSelection({ identity: IDENTITY, nodeId: 'node-title', fieldPath: 'blocks[0].title', text }))
  assert.equal(ref.schema, STUDIO_SELECTION_SCHEMA)
  assert.equal(ref.kind, 'element')
  assert.equal(ref.mode, 'element')
  assert.equal(ref.range, null)
  assert.equal(ref.nodeId, 'node-title')
  assert.equal(ref.fieldPath, 'blocks[0].title')
  assert.equal(ref.textLength, text.length)
  assert.equal(ref.textDigest, digestText(text))
  assert.match(ref.textDigest, /^fnv1a64:[0-9a-f]{16}$/)
  assert.equal(ref.documentId, IDENTITY.documentId)
  assert.equal(ref.baseRevision, 7)
  assert.equal(ref.versionId, 'ver-7')
  assert.equal(ref.sessionId, IDENTITY.sessionId)
  assert.equal(ref.bindingVersion, 2)
  assert.equal(ref.targetId, IDENTITY.targetId)
  assert.match(ref.selectionId, /^sel_[0-9a-f]{16}$/)

  const json = JSON.stringify(ref)
  assert.equal(json.includes(text), false, '引用不保存原文全文')
  assert.equal(json.includes('data:image'), false)
  assert.equal(json.includes('blob:'), false)
  const parsed = mustOk(parseSelectionRef(json))
  assert.deepEqual(parsed, ref)

  // 同一输入确定性 ID；改节点或原文 ID 改变。
  const again = mustOk(createElementSelection({ identity: IDENTITY, nodeId: 'node-title', fieldPath: 'blocks[0].title', text }))
  assert.equal(again.selectionId, ref.selectionId)
  const otherNode = mustOk(createElementSelection({ identity: IDENTITY, nodeId: 'node-subtitle', fieldPath: 'blocks[0].title', text }))
  assert.notEqual(otherNode.selectionId, ref.selectionId)
  const otherText = mustOk(createElementSelection({ identity: IDENTITY, nodeId: 'node-title', fieldPath: 'blocks[0].title', text: `${text}！` }))
  assert.notEqual(otherText.selectionId, ref.selectionId)
  assert.notEqual(otherText.textDigest, ref.textDigest)
})

test('元素点选：空/纯空白原文、无效身份与非法节点 ID 拒绝', () => {
  mustFail(createElementSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text: '' }), 'EMPTY_SELECTION')
  mustFail(createElementSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text: '  \n\t ' }), 'EMPTY_SELECTION')
  mustFail(createElementSelection({ identity: { ...IDENTITY, documentId: '' }, nodeId: 'n', fieldPath: 'f', text: 'x' }), 'INVALID_INPUT')
  mustFail(createElementSelection({ identity: { ...IDENTITY, baseRevision: -1 }, nodeId: 'n', fieldPath: 'f', text: 'x' }), 'INVALID_INPUT')
  mustFail(createElementSelection({ identity: { ...IDENTITY, baseRevision: 1.5 }, nodeId: 'n', fieldPath: 'f', text: 'x' }), 'INVALID_INPUT')
  mustFail(createElementSelection({ identity: { ...IDENTITY, bindingVersion: -2 }, nodeId: 'n', fieldPath: 'f', text: 'x' }), 'INVALID_INPUT')
  mustFail(createElementSelection({ identity: IDENTITY, nodeId: 'data:text/html,<b>x</b>', fieldPath: 'f', text: 'x' }), 'INVALID_INPUT')
  mustFail(createElementSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'blob:abc', text: 'x' }), 'INVALID_INPUT')
  mustFail(createElementSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text: 'x', selectionId: 'data:x' }), 'INVALID_INPUT')
})

test('文字范围：反向选择归一化、摘要只覆盖选段、相同范围同 ID', () => {
  const text = '01 开场白 02 杯盖可拆洗 03 结尾'
  const start = text.indexOf('杯盖')
  const end = start + '杯盖可拆洗'.length
  const backward = mustOk(createTextRangeSelection({
    identity: IDENTITY, nodeId: 'node-body', fieldPath: 'blocks[1].text', text, anchorOffset: end, focusOffset: start,
  }))
  assert.equal(backward.kind, 'element')
  assert.equal(backward.mode, 'text-range')
  assert.deepEqual(backward.range, { start, end })
  assert.equal(backward.textLength, text.length)
  assert.equal(backward.textDigest, digestText('杯盖可拆洗'))
  assert.notEqual(backward.textDigest, digestText(text))

  const forward = mustOk(createTextRangeSelection({
    identity: IDENTITY, nodeId: 'node-body', fieldPath: 'blocks[1].text', text, anchorOffset: start, focusOffset: end,
  }))
  assert.deepEqual(forward, backward)

  // 选到文末（offset === length）合法。
  const tail = mustOk(createTextRangeSelection({
    identity: IDENTITY, nodeId: 'node-body', fieldPath: 'blocks[1].text', text, anchorOffset: text.length, focusOffset: text.length - 2,
  }))
  assert.deepEqual(tail.range, { start: text.length - 2, end: text.length })

  // 序列化 + 解析往返。
  assert.deepEqual(mustOk(parseSelectionRef(JSON.stringify(backward))), backward)
})

test('文字范围：空选、空白选段、越界与非整数偏移拒绝', () => {
  const text = '开头  结尾'
  mustFail(createTextRangeSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text, anchorOffset: 2, focusOffset: 2 }), 'EMPTY_SELECTION')
  mustFail(createTextRangeSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text, anchorOffset: 2, focusOffset: 4 }), 'EMPTY_SELECTION')
  mustFail(createTextRangeSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text, anchorOffset: -1, focusOffset: 2 }), 'OUT_OF_BOUNDS')
  mustFail(createTextRangeSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text, anchorOffset: 0, focusOffset: text.length + 1 }), 'OUT_OF_BOUNDS')
  mustFail(createTextRangeSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text, anchorOffset: 1.5, focusOffset: 3 }), 'INVALID_INPUT')
  mustFail(createTextRangeSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text, anchorOffset: Number.NaN, focusOffset: 3 }), 'INVALID_INPUT')
})

/* -------------------------------------------------------------------------- */
/* 指针 → 作品坐标                                                             */
/* -------------------------------------------------------------------------- */

test('指针换算：容器偏移、缩放、平移（无旋转/无滚动）', () => {
  // 作品 1000×800 以 0.5 缩放显示为 500×400，在 800×600 可视容器内居中。
  const geometry: StudioSurfaceGeometry = {
    workWidth: 1000,
    workHeight: 800,
    viewport: { left: 120, top: 80, width: 800, height: 600 },
    scale: 0.5,
  }
  // 作品显示区左上角在 client = (120+150, 80+100) = (270, 180)，右下角 (770, 580)。
  const topLeft = mustOk(clientPointToNormalized(geometry, pointer(270, 180)))
  approx(topLeft[0], 0)
  approx(topLeft[1], 0)
  const bottomRight = mustOk(clientPointToNormalized(geometry, pointer(770, 580)))
  approx(bottomRight[0], 1)
  approx(bottomRight[1], 1)
  const center = mustOk(clientPointToNormalized(geometry, pointer(520, 380)))
  approx(center[0], 0.5)
  approx(center[1], 0.5)
  // 缩放后：client 偏移 (100, 50) → 作品偏移 (200, 100) → 归一化 (0.2, 0.125)。
  const work = mustOk(clientPointToWork(geometry, pointer(620, 430)))
  approx(work.x, 700)
  approx(work.y, 500)
  const normalized = mustOk(clientPointToNormalized(geometry, pointer(620, 430)))
  approx(normalized[0], 0.7)
  approx(normalized[1], 0.625)

  // 平移：作品中心右移 50 CSS px，原 center 指针偏移 -50 CSS → 作品偏移 -100 px → 0.4。
  const panned: StudioSurfaceGeometry = { ...geometry, panX: 50 }
  const pannedPoint = mustOk(clientPointToNormalized(panned, pointer(520, 380)))
  approx(pannedPoint[0], 0.4)
  approx(pannedPoint[1], 0.5)

  // 留白/空区：容器左上角留白处不产生选区。
  mustFail(clientPointToNormalized(geometry, pointer(121, 81)), 'OUT_OF_BOUNDS')
  mustFail(clientPointToNormalized(geometry, pointer(269, 380)), 'OUT_OF_BOUNDS')
  mustFail(clientPointToNormalized(geometry, pointer(771, 380)), 'OUT_OF_BOUNDS')
  // 容器之外。
  mustFail(clientPointToNormalized(geometry, pointer(119, 81)), 'OUT_OF_BOUNDS')
  mustFail(clientPointToNormalized(geometry, pointer(921, 380)), 'OUT_OF_BOUNDS')
})

test('指针换算：滚动内容区只加一次滚动，不重复计滚动或视口偏移', () => {
  const geometry: StudioSurfaceGeometry = {
    workWidth: 1000,
    workHeight: 800,
    viewport: { left: 120, top: 80, width: 600, height: 400 },
    contentWidth: 2000,
    contentHeight: 1600,
    scrollLeft: 300,
    scrollTop: 500,
    scale: 0.5,
  }
  // 内容中心 (1000, 800)；作品显示 500×400，内容坐标范围 x 750..1250, y 600..1000。
  // 可见区 client 对应内容坐标：x = clientX-120+300，y = clientY-80+500。
  // client (720, 480) → 内容 (900, 900) → 作品 (300, 600) → 归一化 (0.3, 0.75)。
  const visibleCorner = mustOk(clientPointToNormalized(geometry, pointer(720, 480)))
  approx(visibleCorner[0], 0.3)
  approx(visibleCorner[1], 0.75)
  const workVisible = mustOk(clientPointToWork(geometry, pointer(720, 480)))
  approx(workVisible.x, 300)
  approx(workVisible.y, 600)
  // 同一作品点在滚动前后：滚动增加 50 → 同一内容点在屏幕上上移 50。
  const scrolled = mustOk(clientPointToNormalized({ ...geometry, scrollTop: 550 }, pointer(720, 430)))
  approx(scrolled[0], 0.3)
  approx(scrolled[1], 0.75)
  // 若错误地再加一次滚动/把 scrollLeft 当成 client 偏移，这里不会映射到左下可见角。
  const leftBottom = mustOk(clientPointToNormalized(geometry, pointer(570, 480)))
  approx(leftBottom[0], 0)
  approx(leftBottom[1], 0.75)
  // 可见区左上角对应内容 (300, 500)，在作品之外 → 越界。
  mustFail(clientPointToNormalized(geometry, pointer(120, 80)), 'OUT_OF_BOUNDS')
})

test('指针换算：设备像素比永不参与（高分屏不乘 DPR）', () => {
  const geometry: StudioSurfaceGeometry = { ...BASE_GEOMETRY, viewport: { left: 0, top: 0, width: 1000, height: 800 }, scale: 1 }
  const plain = mustOk(clientPointToNormalized(geometry, pointer(250, 200)))
  const dpr2 = mustOk(clientPointToNormalized({ ...geometry, devicePixelRatio: 2 }, pointer(250, 200)))
  const dpr3 = mustOk(clientPointToNormalized({ ...geometry, devicePixelRatio: 3 }, pointer(250, 200)))
  assert.deepEqual(dpr2, plain)
  assert.deepEqual(dpr3, plain)
  approx(plain[0], 0.25)
  approx(plain[1], 0.25)
  // 高分屏 + 缩放：仍只按 CSS 像素的 scale 逆变换。
  const zoomedDpr: StudioSurfaceGeometry = { ...geometry, scale: 2, devicePixelRatio: 3 }
  // 缩放 2 后作品显示 2000×1600，居中于 1000×800：client(0,0) → 内容(0,0) → 相对中心 (-500,-400) → 除以 2 → 作品 (250,200) → (0.25,0.25)。
  const mapped = mustOk(clientPointToNormalized(zoomedDpr, pointer(0, 0)))
  approx(mapped[0], 0.25)
  approx(mapped[1], 0.25)
})

test('指针换算：绕作品中心顺时针旋转的逆变换', () => {
  const geometry: StudioSurfaceGeometry = {
    workWidth: 200,
    workHeight: 100,
    viewport: { left: 0, top: 0, width: 200, height: 100 },
    rotationDeg: 90,
  }
  // 作品顶边中点 (100, 0) 旋转 90° 后落在中心右侧 (150, 50)。
  const rightOfCenter = mustOk(clientPointToWork(geometry, pointer(150, 50)))
  approx(rightOfCenter.x, 100, 1e-6)
  approx(rightOfCenter.y, 0, 1e-6)
  // 作品右侧 50px 处（原 (150, 50)）顺时针转 90° 后落在中心下方 (100, 100)。
  const belowCenter = mustOk(clientPointToNormalized(geometry, pointer(100, 100)))
  approx(belowCenter[0], 0.75, 1e-9)
  approx(belowCenter[1], 0.5, 1e-9)
  // 作品右侧 25px 处顺时针转 90° 后位于中心下方 25px → 作品内 (125, 50) → (0.625, 0.5)。
  const lower = mustOk(clientPointToNormalized(geometry, pointer(100, 75)))
  approx(lower[0], 0.625, 1e-9)
  approx(lower[1], 0.5, 1e-9)
})

test('指针换算：无效几何/指针拒绝', () => {
  mustFail(clientPointToNormalized({ ...BASE_GEOMETRY, workWidth: 0 }, pointer(1, 1)), 'INVALID_GEOMETRY')
  mustFail(clientPointToNormalized({ ...BASE_GEOMETRY, scale: 0 }, pointer(1, 1)), 'INVALID_GEOMETRY')
  mustFail(clientPointToNormalized({ ...BASE_GEOMETRY, scale: -1 }, pointer(1, 1)), 'INVALID_GEOMETRY')
  mustFail(clientPointToNormalized({ ...BASE_GEOMETRY, viewport: { left: 0, top: 0, width: 0, height: 10 } }, pointer(1, 1)), 'INVALID_GEOMETRY')
  mustFail(clientPointToNormalized({ ...BASE_GEOMETRY, rotationDeg: Number.NaN }, pointer(1, 1)), 'INVALID_GEOMETRY')
  mustFail(clientPointToNormalized({ ...BASE_GEOMETRY, devicePixelRatio: 0 }, pointer(1, 1)), 'INVALID_GEOMETRY')
  mustFail(clientPointToNormalized({ ...BASE_GEOMETRY, contentWidth: -5 }, pointer(1, 1)), 'INVALID_GEOMETRY')
  mustFail(clientPointToNormalized(BASE_GEOMETRY, pointer(Number.NaN, 10)), 'INVALID_INPUT')
  mustFail(clientPointToNormalized(BASE_GEOMETRY, pointer(10, Number.POSITIVE_INFINITY)), 'INVALID_INPUT')
  mustFail(clientPointToNormalized(null as unknown as StudioSurfaceGeometry, pointer(1, 1)), 'INVALID_GEOMETRY')
})

/* -------------------------------------------------------------------------- */
/* 框选矩形                                                                     */
/* -------------------------------------------------------------------------- */

function regionInput(overrides: Partial<CreateRegionSelectionInput> = {}): CreateRegionSelectionInput {
  return {
    identity: IDENTITY,
    asset: ASSET,
    geometry: BASE_GEOMETRY,
    start: pointer(200, 200),
    end: pointer(500, 400),
    ...overrides,
  }
}

test('框选矩形：归一化、反向拖拽等价、蒙版标记区分、可序列化', () => {
  const ref = mustOk(createRegionSelection(regionInput()))
  assert.equal(ref.schema, STUDIO_SELECTION_SCHEMA)
  assert.equal(ref.kind, 'frame')
  assert.equal(ref.mode, 'region')
  assert.deepEqual(ref.rect01, { x: 0.2, y: 0.25, width: 0.3, height: 0.25 })
  assert.deepEqual(ref.paths01, [])
  assert.equal(ref.strokeWidth01, null)
  assert.equal(ref.assetRef, ASSET.assetRef)
  assert.equal(ref.assetHash, ASSET.assetHash)
  assert.equal(ref.width, 1000)
  assert.equal(ref.height, 800)
  assert.equal(ref.baseRevision, 7)
  assert.equal(ref.versionId, 'ver-7')
  assert.equal(ref.markersBakedIn, false)
  assert.equal(ref.baseLayer, 'clean-asset')
  // 默认（不支持真实蒙版）：参考标记，仅可整张重出；不得宣称局部重绘。
  assert.equal(ref.markKind, 'reference-overlay')
  const referencePolicy = frameMarkPolicy(ref.markKind)
  assert.equal(referencePolicy.supportsLocalInpaint, false)
  assert.equal(referencePolicy.editMode, 'whole-image-regenerate')
  assert.equal(referencePolicy.markersBakedIn, false)
  assert.equal(referencePolicy.editBase, 'clean-asset')
  assert.match(referencePolicy.notice, /整张/)

  // 工具明确支持真实二值蒙版才标记 binary-mask。
  const masked = mustOk(createRegionSelection(regionInput({ maskSupported: true })))
  assert.equal(masked.markKind, 'binary-mask')
  assert.equal(masked.markersBakedIn, false)
  const maskPolicy = frameMarkPolicy(masked.markKind)
  assert.equal(maskPolicy.supportsLocalInpaint, true)
  assert.equal(maskPolicy.editMode, 'local-inpaint')
  assert.equal(maskPolicy.editBase, 'clean-asset')
  assert.notEqual(masked.selectionId, ref.selectionId)
  mustFail(createRegionSelection(regionInput({ maskSupported: 'yes' as unknown as boolean })), 'INVALID_INPUT')

  // 反向拖拽（右下 → 左上）归一化到同一矩形与同一 ID。
  const reversed = mustOk(createRegionSelection(regionInput({ start: pointer(500, 400), end: pointer(200, 200) })))
  assert.deepEqual(reversed.rect01, ref.rect01)
  assert.equal(reversed.selectionId, ref.selectionId)
  assert.deepEqual(mustOk(parseSelectionRef(JSON.stringify(ref))), ref)
  const json = JSON.stringify(ref)
  assert.equal(json.includes('data:'), false)
  assert.equal(json.includes('blob:'), false)
})

test('框选矩形：缩放/滚动/容器偏移组合下归一化', () => {
  const geometry: StudioSurfaceGeometry = {
    workWidth: 1000,
    workHeight: 800,
    viewport: { left: 120, top: 80, width: 600, height: 400 },
    contentWidth: 2000,
    contentHeight: 1600,
    scrollLeft: 300,
    scrollTop: 500,
    scale: 0.5,
  }
  // 可见区 client 范围内：client (600, 280) → 内容 (780, 700) → 相对中心 (-220,-100)/0.5 → 作品 (60, 200) → (0.06, 0.25)。
  // client (700, 440) → 内容 (880, 860) → 相对中心 (-120,+60)/0.5 → 作品 (260, 520) → (0.26, 0.65)。
  const ref = mustOk(createRegionSelection(regionInput({ geometry, start: pointer(700, 440), end: pointer(600, 280) })))
  assert.deepEqual(ref.rect01, { x: 0.06, y: 0.25, width: 0.2, height: 0.4 })
})

test('框选矩形：取消、空选、过小误触、留白越界与容器外拒绝，不产引用', () => {
  const cancelled = createRegionSelection(regionInput({ cancelled: true }))
  mustFail(cancelled, 'CANCELLED')
  assert.equal('value' in cancelled, false)

  mustFail(createRegionSelection(regionInput({ start: pointer(200, 200), end: pointer(200, 200) })), 'EMPTY_SELECTION')
  // 0.0005 归一化（< 0.001 最小边长）为误触/空选。
  mustFail(createRegionSelection(regionInput({ start: pointer(200, 200), end: pointer(200.5, 210) })), 'EMPTY_SELECTION')
  // 终点落在留白（作品显示区之外但容器内）。
  const letterboxed: StudioSurfaceGeometry = {
    workWidth: 1000,
    workHeight: 800,
    viewport: { left: 0, top: 0, width: 1000, height: 800 },
    contentWidth: 1000,
    contentHeight: 1200,
    scale: 0.5,
  }
  // 作品显示 500×400 居中于内容 1000×1200：内容 y 400..800；终点 y = 100 位于留白。
  mustFail(createRegionSelection(regionInput({ geometry: letterboxed, start: pointer(250, 400), end: pointer(750, 100) })), 'OUT_OF_BOUNDS')
  // 起点在容器可见框之外。
  mustFail(createRegionSelection(regionInput({ start: pointer(-5, 100), end: pointer(300, 300) })), 'OUT_OF_BOUNDS')
  // 结束点在作品外（旋转后）。
  const rotated: StudioSurfaceGeometry = {
    workWidth: 200,
    workHeight: 100,
    viewport: { left: 0, top: 0, width: 200, height: 100 },
    rotationDeg: 45,
  }
  // 起点 (10,10) 逆旋转后仍在作品内；终点 (199,1) 逆旋转后落在作品上方之外 → OUT_OF_BOUNDS。
  mustFail(createRegionSelection(regionInput({ asset: { ...ASSET, width: 200, height: 100 }, geometry: rotated, start: pointer(10, 10), end: pointer(199, 1) })), 'OUT_OF_BOUNDS')
})

test('框选矩形：资产引用不能是 data:/blob:，几何尺寸必须与资产一致', () => {
  mustFail(createRegionSelection(regionInput({ asset: { ...ASSET, assetRef: 'data:image/png;base64,AAAA' } })), 'INVALID_ASSET_REF')
  mustFail(createRegionSelection(regionInput({ asset: { ...ASSET, assetRef: 'blob:https://example.test/1' } })), 'INVALID_ASSET_REF')
  mustFail(createRegionSelection(regionInput({ asset: { ...ASSET, width: 0 } })), 'INVALID_ASSET_REF')
  mustFail(createRegionSelection(regionInput({ geometry: { ...BASE_GEOMETRY, workWidth: 900 } })), 'INVALID_GEOMETRY')
  mustFail(createRegionSelection(regionInput({ identity: { ...IDENTITY, sessionId: '' } })), 'INVALID_INPUT')
})

/* -------------------------------------------------------------------------- */
/* 画笔路径                                                                     */
/* -------------------------------------------------------------------------- */

function penInput(overrides: Partial<CreatePenSelectionInput> = {}): CreatePenSelectionInput {
  return {
    identity: IDENTITY,
    asset: ASSET,
    geometry: BASE_GEOMETRY,
    strokes: [
      { points: [pointer(100, 200), pointer(100, 200), pointer(300, 400)] },
      { points: [pointer(500, 100), pointer(700, 300)] },
    ],
    strokeWidthPx: 4,
    ...overrides,
  }
}

test('画笔路径：多笔归一化、重复点折叠、外接矩形与笔宽', () => {
  const ref = mustOk(createPenSelection(penInput()))
  assert.equal(ref.kind, 'frame')
  assert.equal(ref.mode, 'pen')
  assert.deepEqual(ref.paths01, [
    [[0.1, 0.25], [0.3, 0.5]],
    [[0.5, 0.125], [0.7, 0.375]],
  ])
  assert.deepEqual(ref.rect01, { x: 0.1, y: 0.125, width: 0.6, height: 0.375 })
  // 4 CSS px @ scale1 → 4 作品 px / 1000 → 0.004。
  assert.equal(ref.strokeWidth01, 0.004)
  assert.equal(ref.markKind, 'reference-overlay')
  assert.equal(ref.markersBakedIn, false)
  assert.equal(ref.baseLayer, 'clean-asset')
  assert.equal(ref.baseRevision, 7)
  assert.equal(ref.versionId, 'ver-7')
  assert.equal(ref.sessionId, IDENTITY.sessionId)
  assert.equal(ref.targetId, IDENTITY.targetId)
  assert.equal(ref.bindingVersion, 2)
  assert.deepEqual(mustOk(parseSelectionRef(JSON.stringify(ref))), ref)

  // 默认笔宽 3；支持真实蒙版时标记 binary-mask。
  const masked = mustOk(createPenSelection(penInput({ strokeWidthPx: undefined, maskSupported: true })))
  assert.equal(masked.strokeWidth01, 0.003)
  assert.equal(masked.markKind, 'binary-mask')
  assert.equal(frameMarkPolicy(masked.markKind).supportsLocalInpaint, true)
  // 空笔画被忽略，仅剩非空笔画。
  const sparse = mustOk(createPenSelection(penInput({ strokes: [{ points: [] }, ...penInput().strokes] })))
  assert.deepEqual(sparse.paths01, ref.paths01)
})

test('画笔路径：缩放+滚动+容器偏移下换算，笔宽按缩放归一化', () => {
  const geometry: StudioSurfaceGeometry = {
    workWidth: 500,
    workHeight: 500,
    viewport: { left: 40, top: 30, width: 400, height: 400 },
    contentWidth: 800,
    contentHeight: 800,
    scrollLeft: 100,
    scrollTop: 150,
    scale: 2,
  }
  const asset: StudioAssetIdentity = { ...ASSET, width: 500, height: 500 }
  // client(240,230) → 内容(300,350) → 相对内容中心(400,400) 为 (-100,-50) → /2 → 作品 (200,225) → (0.4,0.45)。
  // client(440,430) → 内容(500,550) → (+100,+150) → /2 → 作品 (300,325) → (0.6,0.65)。
  const ref = mustOk(createPenSelection({
    identity: IDENTITY,
    asset,
    geometry,
    strokes: [{ points: [pointer(240, 230), pointer(440, 430)] }],
    strokeWidthPx: 10,
  }))
  assert.deepEqual(ref.paths01, [[[0.4, 0.45], [0.6, 0.65]]])
  assert.deepEqual(ref.rect01, { x: 0.4, y: 0.45, width: 0.2, height: 0.2 })
  // 10 CSS px / scale2 = 5 作品 px；/ 500 = 0.01。
  assert.equal(ref.strokeWidth01, 0.01)
  // 越界：client(39, 230) 在容器外。
  mustFail(createPenSelection({
    identity: IDENTITY, asset, geometry,
    strokes: [{ points: [pointer(39, 230), pointer(240, 230)] }],
  }), 'OUT_OF_BOUNDS')
})

test('画笔路径：取消、空路径、越界、笔宽非法、超限全部拒绝', () => {
  const cancelled = createPenSelection(penInput({ cancelled: true }))
  mustFail(cancelled, 'CANCELLED')
  assert.equal('value' in cancelled, false)
  mustFail(createPenSelection(penInput({ strokes: [] })), 'EMPTY_SELECTION')
  mustFail(createPenSelection(penInput({ strokes: [{ points: [] }] })), 'EMPTY_SELECTION')
  mustFail(createPenSelection(penInput({ strokes: [{ points: [pointer(100, 100), pointer(100.2, 100)] }, { points: [pointer(500, 500), pointer(1001, 100)] }] })), 'OUT_OF_BOUNDS')
  mustFail(createPenSelection(penInput({ strokeWidthPx: 0 })), 'INVALID_INPUT')
  mustFail(createPenSelection(penInput({ strokeWidthPx: -3 })), 'INVALID_INPUT')
  mustFail(createPenSelection(penInput({ strokeWidthPx: Number.NaN })), 'INVALID_INPUT')
  mustFail(createPenSelection(penInput({ strokeWidthPx: SELECTION_LIMITS.maxStrokeWidthCssPx + 1 })), 'LIMIT_EXCEEDED')
  // 笔宽超过作品宽度（换算后归一化 > 1）。
  mustFail(createPenSelection(penInput({
    strokeWidthPx: 256,
    geometry: { workWidth: 200, workHeight: 160, viewport: { left: 0, top: 0, width: 200, height: 160 }, scale: 1 },
    asset: { ...ASSET, width: 200, height: 160 },
    strokes: [{ points: [pointer(10, 10), pointer(50, 50)] }],
  })), 'LIMIT_EXCEEDED')

  // 笔画数超限。
  const manyStrokes = Array.from({ length: SELECTION_LIMITS.maxPaths + 1 }, () => ({ points: [pointer(100, 100)] }))
  mustFail(createPenSelection(penInput({ strokes: manyStrokes })), 'LIMIT_EXCEEDED')
  // 单笔点数超限。
  const longStroke = Array.from({ length: SELECTION_LIMITS.maxPointsPerPath + 1 }, () => pointer(100, 100))
  mustFail(createPenSelection(penInput({ strokes: [{ points: longStroke }] })), 'LIMIT_EXCEEDED')
  // 总点数超限（多笔累计）。
  const denseStroke = (offset: number) => Array.from({ length: 1800 }, (_, index) => pointer(100 + (index % 50), 100 + offset))
  mustFail(createPenSelection(penInput({ strokes: [{ points: denseStroke(0) }, { points: denseStroke(1) }, { points: denseStroke(2) }, { points: denseStroke(3) }, { points: denseStroke(4) }] })), 'LIMIT_EXCEEDED')
})

/* -------------------------------------------------------------------------- */
/* 安全裁片边界                                                                 */
/* -------------------------------------------------------------------------- */

test('安全裁片：左上向下取整、右下向上取整、少量上下文留白', () => {
  const bounds = mustOk(computeSafeCropBounds(
    { x: 0.2, y: 0.25, width: 0.3, height: 0.25 },
    { width: 1000, height: 800 },
  ))
  // 选区像素：x 200..500 (300px)，y 200..400 (200px)；最长边 300 × 3% = 9px；四边各扩 9px 且未触及原图边缘。
  assert.deepEqual(bounds, {
    left: 191, top: 191, right: 509, bottom: 409,
    width: 318, height: 218,
    paddingPx: 9, sourceWidth: 1000, sourceHeight: 800,
    clampedEdges: [],
  })

  // 小数像素：100.4 → floor 100；200.6 → ceil 201。
  const fractional = mustOk(computeSafeCropBounds(
    { x: 0.1004, y: 0.1004, width: 0.1002, height: 0.1002 },
    { width: 1000, height: 1000 },
  ))
  // 基准 [100,201]×[100,201]，最长边 101 × 3% = 3.03 → ceil 4 → 低于最小留白 8 → 取 8。
  assert.equal(fractional.paddingPx, 8)
  assert.deepEqual({ left: fractional.left, top: fractional.top, right: fractional.right, bottom: fractional.bottom }, { left: 92, top: 92, right: 209, bottom: 209 })
  assert.deepEqual(fractional.clampedEdges, [])
  // 裁片完整包住浮点选区。
  assert.ok(92 <= 100.4 && 209 >= 200.6)

  // 浮点误差边界：整数像素不被误减/误增。
  const exact = mustOk(computeSafeCropBounds(
    { x: 0.3, y: 0.3, width: 0.4, height: 0.4 },
    { width: 1000, height: 1000 },
    { paddingRatio: 0, minPaddingPx: 0, maxPaddingPx: 0 },
  ))
  assert.deepEqual({ left: exact.left, top: exact.top, right: exact.right, bottom: exact.bottom }, { left: 300, top: 300, right: 700, bottom: 700 })
  assert.equal(exact.paddingPx, 0)
})

test('安全裁片：触边截断（clamp）、覆盖整图、留白上下限', () => {
  // 左上角小选区。
  const topLeft = mustOk(computeSafeCropBounds({ x: 0.001, y: 0.001, width: 0.01, height: 0.01 }, { width: 1000, height: 1000 }))
  // 基准 [1,11]×[1,11]，span 10，pad ceil(0.3)=1 → 夹到最小 8。
  assert.equal(topLeft.paddingPx, 8)
  assert.deepEqual({ left: topLeft.left, top: topLeft.top, right: topLeft.right, bottom: topLeft.bottom }, { left: 0, top: 0, right: 19, bottom: 19 })
  assert.deepEqual(topLeft.clampedEdges, ['left', 'top'])

  // 右下角小选区。
  const bottomRight = mustOk(computeSafeCropBounds({ x: 0.989, y: 0.989, width: 0.01, height: 0.01 }, { width: 1000, height: 1000 }))
  assert.equal(bottomRight.paddingPx, 8)
  assert.deepEqual({ left: bottomRight.left, top: bottomRight.top, right: bottomRight.right, bottom: bottomRight.bottom }, { left: 981, top: 981, right: 1000, bottom: 1000 })
  assert.deepEqual(bottomRight.clampedEdges, ['right', 'bottom'])

  // 覆盖整图：四面都截边，边界即原图。
  const whole = mustOk(computeSafeCropBounds({ x: 0, y: 0, width: 1, height: 1 }, { width: 1000, height: 800 }))
  assert.deepEqual({ left: whole.left, top: whole.top, right: whole.right, bottom: whole.bottom }, { left: 0, top: 0, right: 1000, bottom: 800 })
  assert.deepEqual(whole.clampedEdges, ['left', 'top', 'right', 'bottom'])
  assert.equal(whole.width, 1000)
  assert.equal(whole.height, 800)

  // 留白上限：大选区按比例会超过 48px → 夹到 48；选区距边 50px，尚未触边。
  const big = mustOk(computeSafeCropBounds({ x: 0.05, y: 0.05, width: 0.9, height: 0.9 }, { width: 1000, height: 1000 }, { paddingRatio: 0.2 }))
  assert.equal(big.paddingPx, 48)
  assert.deepEqual({ left: big.left, top: big.top, right: big.right, bottom: big.bottom }, { left: 2, top: 2, right: 998, bottom: 998 })
  assert.deepEqual(big.clampedEdges, [])

  // 自定义上限与相对比例。
  const custom = mustOk(computeSafeCropBounds(
    { x: 0.2, y: 0.25, width: 0.3, height: 0.25 },
    { width: 1000, height: 800 },
    { paddingRatio: 0.1, minPaddingPx: 4, maxPaddingPx: 20 },
  ))
  // 最长边 300 × 10% = 30 → 夹到 20。
  assert.equal(custom.paddingPx, 20)
  assert.deepEqual({ left: custom.left, top: custom.top, right: custom.right, bottom: custom.bottom }, { left: 180, top: 180, right: 520, bottom: 420 })
})

test('安全裁片：尺寸/总像素上限触发 LIMIT_EXCEEDED，非法入参拒绝', () => {
  mustFail(computeSafeCropBounds({ x: 0, y: 0, width: 1, height: 1 }, { width: 6000, height: 4000 }), 'LIMIT_EXCEEDED')
  const allowed = mustOk(computeSafeCropBounds(
    { x: 0, y: 0, width: 1, height: 1 },
    { width: 6000, height: 4000 },
    { paddingRatio: 0, minPaddingPx: 0, maxPaddingPx: 0, maxSidePx: 8000, maxPixels: 30_000_000 },
  ))
  assert.deepEqual({ width: allowed.width, height: allowed.height }, { width: 6000, height: 4000 })

  // 单边允许但总像素超限。
  mustFail(computeSafeCropBounds(
    { x: 0, y: 0, width: 1, height: 1 },
    { width: 5000, height: 5000 },
    { paddingRatio: 0, minPaddingPx: 0, maxPaddingPx: 0, maxSidePx: 6000, maxPixels: 20_000_000 },
  ), 'LIMIT_EXCEEDED')

  mustFail(computeSafeCropBounds({ x: 0.2, y: 0.2, width: 0, height: 0.1 }, { width: 1000, height: 1000 }), 'EMPTY_SELECTION')
  mustFail(computeSafeCropBounds({ x: 0.9, y: 0.1, width: 0.2, height: 0.1 }, { width: 1000, height: 1000 }), 'OUT_OF_BOUNDS')
  mustFail(computeSafeCropBounds({ x: -0.1, y: 0.1, width: 0.2, height: 0.1 }, { width: 1000, height: 1000 }), 'OUT_OF_BOUNDS')
  mustFail(computeSafeCropBounds({ x: Number.NaN, y: 0.1, width: 0.2, height: 0.1 }, { width: 1000, height: 1000 }), 'INVALID_INPUT')
  mustFail(computeSafeCropBounds({ x: 0.1, y: 0.1, width: 0.2, height: 0.2 }, { width: 0, height: 1000 }), 'INVALID_INPUT')
  mustFail(computeSafeCropBounds({ x: 0.1, y: 0.1, width: 0.2, height: 0.2 }, { width: 1000, height: 1000 }, { paddingRatio: -1 }), 'INVALID_INPUT')
  mustFail(computeSafeCropBounds({ x: 0.1, y: 0.1, width: 0.2, height: 0.2 }, { width: 1000, height: 1000 }, { minPaddingPx: 20, maxPaddingPx: 10 }), 'INVALID_INPUT')
})

test('由画面引用直接解析裁片；元素选区不能裁片', () => {
  const region = mustOk(createRegionSelection(regionInput()))
  const bounds = mustOk(resolveCropBounds(region))
  assert.deepEqual(bounds, {
    left: 191, top: 191, right: 509, bottom: 409,
    width: 318, height: 218,
    paddingPx: 9, sourceWidth: 1000, sourceHeight: 800,
    clampedEdges: [],
  })
  const element = mustOk(createElementSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text: '标题' }))
  mustFail(resolveCropBounds(element), 'INVALID_SELECTION')
  // 被篡改的引用（越界矩形）解析失败，不计算裁片。
  const tampered = { ...region, rect01: { x: 0.9, y: 0.9, width: 0.5, height: 0.5 } } as StudioFrameSelectionRef
  mustFail(resolveCropBounds(tampered), 'OUT_OF_BOUNDS')
})

test('裁片质量归一化与产物尺寸/体积/质量上限', () => {
  assert.equal(mustOk(normalizeCropQuality(undefined)), 0.9)
  assert.equal(mustOk(normalizeCropQuality(0.99)), 0.95)
  assert.equal(mustOk(normalizeCropQuality(0.1)), 0.5)
  assert.equal(mustOk(normalizeCropQuality(0.8)), 0.8)
  assert.equal(mustOk(normalizeCropQuality(0.7, { min: 0.6, max: 0.8 })), 0.7)
  assert.equal(mustOk(normalizeCropQuality(0.1, { min: 0.6, max: 0.8 })), 0.6)
  mustFail(normalizeCropQuality(Number.NaN), 'INVALID_INPUT')
  mustFail(normalizeCropQuality(Number.POSITIVE_INFINITY), 'INVALID_INPUT')
  mustFail(normalizeCropQuality(0.8, { min: 0.9, max: 0.5 }), 'INVALID_INPUT')

  const good = { bytes: 200_000, width: 1200, height: 900, quality: 0.9 }
  assert.deepEqual(mustOk(validateCropArtifact(good)), good)
  mustFail(validateCropArtifact({ ...good, bytes: SELECTION_LIMITS.maxCropBytes + 1 }), 'LIMIT_EXCEEDED')
  mustFail(validateCropArtifact({ ...good, bytes: 2_000, width: 5000, height: 100 }), 'LIMIT_EXCEEDED')
  mustFail(validateCropArtifact({ ...good, bytes: 2_000, width: 5000, height: 5000 }, { maxSidePx: 6000, maxPixels: 20_000_000 }), 'LIMIT_EXCEEDED')
  mustFail(validateCropArtifact({ ...good, quality: 0.99 }), 'INVALID_INPUT')
  mustFail(validateCropArtifact({ ...good, quality: 0.2 }), 'INVALID_INPUT')
  mustFail(validateCropArtifact({ ...good, quality: 0.4 }, { minQuality: 0.5, maxQuality: 0.9 }), 'INVALID_INPUT')
  mustFail(validateCropArtifact({ ...good, bytes: 0 }), 'INVALID_INPUT')
  mustFail(validateCropArtifact({ ...good, bytes: 1024.5 }), 'INVALID_INPUT')
  mustFail(validateCropArtifact({ ...good, width: 0 }), 'INVALID_INPUT')
  mustFail(validateCropArtifact({ ...good, quality: 0 }), 'INVALID_INPUT')
})

/* -------------------------------------------------------------------------- */
/* 复核与反序列化                                                               */
/* -------------------------------------------------------------------------- */

const CURRENT_ELEMENT = {
  documentId: IDENTITY.documentId,
  revision: 7,
  versionId: 'ver-7',
  sessionId: IDENTITY.sessionId,
  bindingVersion: 2,
  targetId: IDENTITY.targetId,
}

test('复核：当前状态一致时通过；revision/versionId 变化 → STALE_REVISION', () => {
  const text = '01 开场白 02 杯盖可拆洗 03 结尾'
  const start = text.indexOf('杯盖')
  const end = start + 5
  const element = mustOk(createTextRangeSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text, anchorOffset: start, focusOffset: end }))
  assert.deepEqual(mustOk(revalidateSelection(element, { ...CURRENT_ELEMENT, text })), element)

  mustFail(revalidateSelection(element, { ...CURRENT_ELEMENT, revision: 8, text }), 'STALE_REVISION')
  mustFail(revalidateSelection(element, { ...CURRENT_ELEMENT, versionId: 'ver-8', text }), 'STALE_REVISION')
  mustFail(revalidateSelection(element, { ...CURRENT_ELEMENT, revision: undefined, text }), 'INVALID_INPUT')
  mustFail(revalidateSelection(element, { ...CURRENT_ELEMENT, revision: -1, text }), 'INVALID_INPUT')
  mustFail(revalidateSelection(element, { ...CURRENT_ELEMENT, revision: 7.5, text }), 'INVALID_INPUT')
})

test('复核：目标/会话/绑定/作品变化或删除 → TARGET_CHANGED；取消 → CANCELLED', () => {
  const element = mustOk(createElementSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text: '标题' }))
  const base = { ...CURRENT_ELEMENT, text: '标题' }
  mustFail(revalidateSelection(element, { ...base, documentId: 'doc-other' }), 'TARGET_CHANGED')
  mustFail(revalidateSelection(element, { ...base, sessionId: 'sess-other' }), 'TARGET_CHANGED')
  mustFail(revalidateSelection(element, { ...base, targetId: 'target-other' }), 'TARGET_CHANGED')
  mustFail(revalidateSelection(element, { ...base, bindingVersion: 3 }), 'TARGET_CHANGED')
  mustFail(revalidateSelection(element, { ...base, targetRemoved: true }), 'TARGET_CHANGED')

  const cancelled = revalidateSelection(element, { ...base, cancelled: true })
  mustFail(cancelled, 'CANCELLED')
  assert.equal('value' in cancelled, false)
  mustFail(revalidateSelection(element, null as unknown as Parameters<typeof revalidateSelection>[1]), 'INVALID_INPUT')
})

test('复核元素：原文变化 → TEXT_CHANGED；范围外变化不影响选段；缩短越界/空白 → 拒绝', () => {
  const text = '01 开场白 02 杯盖可拆洗 03 结尾'
  const start = text.indexOf('杯盖')
  const end = start + 5
  const rangeRef = mustOk(createTextRangeSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text, anchorOffset: start, focusOffset: end }))
  const base = { ...CURRENT_ELEMENT }

  // 选段外被等长改写：偏移不变、摘要仍覆盖同一片段 → 仍可用。
  const editedOutside = text.replace('开场白', '开场吧')
  assert.deepEqual(mustOk(revalidateSelection(rangeRef, { ...base, text: editedOutside })), rangeRef)
  // 选段内被改写：摘要不符 → TEXT_CHANGED。
  mustFail(revalidateSelection(rangeRef, { ...base, text: text.replace('杯盖可拆洗', '杯盖不可拆') }), 'TEXT_CHANGED')
  // 原文缩短到范围之外 → OUT_OF_BOUNDS。
  mustFail(revalidateSelection(rangeRef, { ...base, text: '01 开场白' }), 'OUT_OF_BOUNDS')
  // 范围内容变成空白 → EMPTY_SELECTION（先于摘要）。
  const spacedText = `${text.slice(0, start)}     ${text.slice(end)}`
  mustFail(revalidateSelection(rangeRef, { ...base, text: spacedText }), 'EMPTY_SELECTION')
  // 未提供当前原文 → INVALID_INPUT。
  mustFail(revalidateSelection(rangeRef, base), 'INVALID_INPUT')

  // 整元素点选：任意文字变化都使摘要不符。
  const whole = mustOk(createElementSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text }))
  assert.deepEqual(mustOk(revalidateSelection(whole, { ...base, text })), whole)
  mustFail(revalidateSelection(whole, { ...base, text: `${text}！` }), 'TEXT_CHANGED')
  mustFail(revalidateSelection(whole, { ...base, text: '   ' }), 'EMPTY_SELECTION')
})

test('复核画面：换图/原图哈希或尺寸变化 → ASSET_CHANGED；蒙版能力丧失 → MASK_UNSUPPORTED', () => {
  const region = mustOk(createRegionSelection(regionInput()))
  const base = { ...CURRENT_ELEMENT, asset: ASSET }
  assert.deepEqual(mustOk(revalidateSelection(region, base)), region)
  // 同 assetRef 但内容哈希变化（同路径换图）。
  mustFail(revalidateSelection(region, { ...base, asset: { ...ASSET, assetHash: 'sha256:2222222222222222222222222222222222222222222222222222222222222222' } }), 'ASSET_CHANGED')
  // 换成另一资产。
  mustFail(revalidateSelection(region, { ...base, asset: { ...ASSET, assetRef: 'asset:poster/other/base.png' } }), 'ASSET_CHANGED')
  // 原图尺寸变化。
  mustFail(revalidateSelection(region, { ...base, asset: { ...ASSET, width: 2000, height: 1600 } }), 'ASSET_CHANGED')
  // 缺少当前资产 → INVALID_INPUT；缺当前 revision → 先报 INVALID_INPUT。
  mustFail(revalidateSelection(region, { ...CURRENT_ELEMENT }), 'INVALID_INPUT')
  mustFail(revalidateSelection(region, { ...base, revision: undefined }), 'INVALID_INPUT')

  // 参考标记选区在蒙版能力丧失后仍可用（本就不宣称局部重绘）。
  assert.deepEqual(mustOk(revalidateSelection(region, { ...base, maskSupported: false })), region)

  // 真实二值蒙版选区：当前支持（或未知）通过，显式不支持 → MASK_UNSUPPORTED。
  const masked = mustOk(createRegionSelection(regionInput({ maskSupported: true })))
  assert.deepEqual(mustOk(revalidateSelection(masked, base)), masked)
  assert.deepEqual(mustOk(revalidateSelection(masked, { ...base, maskSupported: true })), masked)
  mustFail(revalidateSelection(masked, { ...base, maskSupported: false }), 'MASK_UNSUPPORTED')
})

test('解析：拒绝非法 JSON/schema/类型、内嵌数据、越界坐标、超限与未归一化内容', () => {
  const region = mustOk(createRegionSelection(regionInput()))
  const element = mustOk(createElementSelection({ identity: IDENTITY, nodeId: 'n', fieldPath: 'f', text: '标题' }))

  mustFail(parseSelectionRef('{not json'), 'INVALID_SELECTION')
  mustFail(parseSelectionRef('null'), 'INVALID_SELECTION')
  mustFail(parseSelectionRef(42), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...region, schema: 'no996.studio.selection.v0' }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...region, kind: 'unknown' }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...region, selectionId: '' }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...element, mode: 'element', range: { start: 0, end: 1 } }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...element, mode: 'text-range', range: null }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...element, textDigest: 'md5:abc' }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...region, assetRef: 'data:image/png;base64,AAAA' }), 'INVALID_ASSET_REF')
  mustFail(parseSelectionRef({ ...region, assetHash: 'blob:https://example.test/x' }), 'INVALID_ASSET_REF')
  mustFail(parseSelectionRef({ ...region, rect01: { x: 0.9, y: 0.1, width: 0.2, height: 0.1 } }), 'OUT_OF_BOUNDS')
  mustFail(parseSelectionRef({ ...region, rect01: { x: 0.1, y: 0.1, width: 0, height: 0.1 } }), 'EMPTY_SELECTION')
  mustFail(parseSelectionRef({ ...region, markKind: 'none' }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...region, markersBakedIn: true }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...region, baseLayer: 'composited-preview' }), 'INVALID_SELECTION')

  // 画笔引用被篡改：路径点越界 / 空路径 / 笔宽非法。
  const pen = mustOk(createPenSelection(penInput()))
  mustFail(parseSelectionRef({ ...pen, paths01: [[[0, 0], [1.2, 0.5]]] }), 'OUT_OF_BOUNDS')
  mustFail(parseSelectionRef({ ...pen, paths01: [] }), 'EMPTY_SELECTION')
  mustFail(parseSelectionRef({ ...pen, strokeWidth01: 0 }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...region, paths01: [[[0.1, 0.1]]] }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...pen, paths01: Array.from({ length: SELECTION_LIMITS.maxPaths + 1 }, () => [[0.1, 0.1]]) }), 'LIMIT_EXCEEDED')
  mustFail(parseSelectionRef({ ...element, range: { start: 2, end: 1 } }), 'INVALID_SELECTION')
  mustFail(parseSelectionRef({ ...element, mode: 'text-range', range: { start: 0, end: 99 } }), 'OUT_OF_BOUNDS')

  // 合法引用解析后保持 JSON 往返一致。
  assert.deepEqual(mustOk(parseSelectionRef(region)), region)
  assert.deepEqual(mustOk(parseSelectionRef(pen)), pen)
  assert.deepEqual(mustOk(parseSelectionRef(element)), element)
})
