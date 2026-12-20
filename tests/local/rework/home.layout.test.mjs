import test from 'node:test'
import assert from 'node:assert/strict'
import { STAGE3_TEAM_TEMPLATES } from '../../../shared/stage3-contract.ts'
import {
  buildBoardLayout,
  centeredView,
  clampBoardScale,
  fitView,
  metricsForWidth,
  zoomViewAt,
} from '../../../plugins/workbench-brand/src/client/stage3/boardLayout.ts'
import {
  BUSINESS_PAGE_EVENT,
  PAGE_TABS,
  openBusinessPage,
  relatedPagesForRole,
  roleCategory,
  shortDuty,
} from '../../../plugins/workbench-brand/src/client/stage3/boardEntries.ts'

const EPS = 0.001

function close(a, b) {
  return Math.abs(a - b) <= EPS
}

function assertPoint(actual, expected, label) {
  assert.ok(close(actual.x, expected.x) && close(actual.y, expected.y), `${label}: (${actual.x},${actual.y}) != (${expected.x},${expected.y})`)
}

function assertOnCardEdge(point, rect, side, label) {
  if (side === 'left') {
    assert.ok(close(point.x, rect.x) && close(point.y, rect.y + rect.h / 2), `${label} not on left midpoint`)
  } else if (side === 'right') {
    assert.ok(close(point.x, rect.x + rect.w) && close(point.y, rect.y + rect.h / 2), `${label} not on right midpoint`)
  } else if (side === 'top') {
    assert.ok(close(point.x, rect.x + rect.w / 2) && close(point.y, rect.y), `${label} not on top midpoint`)
  } else if (side === 'bottom') {
    assert.ok(close(point.x, rect.x + rect.w / 2) && close(point.y, rect.y + rect.h), `${label} not on bottom midpoint`)
  }
}

function parsePathStart(path) {
  const match = /^M\s*(-?[\d.]+)[ ,](-?[\d.]+)/.exec(path)
  assert.ok(match, `path does not start with M: ${path}`)
  return { x: Number(match[1]), y: Number(match[2]) }
}

function parsePathEnd(path) {
  const match = /(-?[\d.]+)[ ,](-?[\d.]+)\s*$/.exec(path)
  assert.ok(match, `path does not end in coordinates: ${path}`)
  return { x: Number(match[1]), y: Number(match[2]) }
}

test('all five templates produce complete, dynamic board geometry at every responsive width', () => {
  assert.equal(STAGE3_TEAM_TEMPLATES.length, 5)
  const widths = [1440, 1100, 940, 939, 820, 760, 560, 559, 390]
  for (const template of STAGE3_TEAM_TEMPLATES) {
    for (const width of widths) {
      const layout = buildBoardLayout(template, { width })
      const metrics = metricsForWidth(width)
      assert.equal(layout.orientation, metrics.orientation, `${template.id}@${width} orientation`)
      assert.ok(layout.width > 0 && layout.height > 0)
      assert.ok(layout.width >= layout.padding.left + layout.padding.right)
      assert.ok(layout.height >= layout.padding.top + layout.padding.bottom)
      assert.deepEqual(Object.keys(layout.nodes).sort(), template.roles.map((role) => role.id).sort(), `${template.id}@${width} nodes`)
      assert.equal(layout.edges.length, template.layout.handoffEdges.length, `${template.id}@${width} edges from selected organisation`)

      const rects = Object.entries(layout.nodes)
      for (const [id, rect] of rects) {
        assert.ok(Number.isFinite(rect.x) && Number.isFinite(rect.y) && rect.w > 0 && rect.h > 0, `${id} finite rect`)
        assert.ok(rect.x >= layout.padding.left - EPS, `${id} inside left bound`)
        assert.ok(rect.y >= layout.padding.top - EPS, `${id} inside top bound`)
        assert.ok(rect.x + rect.w <= layout.width - layout.padding.right + EPS, `${id} inside right bound`)
        assert.ok(rect.y + rect.h <= layout.height - layout.padding.bottom + EPS, `${id} inside bottom bound`)
      }
      for (let a = 0; a < rects.length; a += 1) {
        for (let b = a + 1; b < rects.length; b += 1) {
          const [ida, ra] = rects[a]
          const [idb, rb] = rects[b]
          const overlapX = Math.min(ra.x + ra.w, rb.x + rb.w) - Math.max(ra.x, rb.x)
          const overlapY = Math.min(ra.y + ra.h, rb.y + rb.h) - Math.max(ra.y, rb.y)
          assert.ok(overlapX <= EPS || overlapY <= EPS, `${template.id}@${width}: nodes ${ida} and ${idb} overlap`)
        }
      }

      const lead = template.roles.find((role) => role.lead)
      const leadRect = layout.nodes[lead.id]
      const leadColumn = layout.columns.findIndex((column) => column.includes(lead.id))
      assert.equal(leadColumn, 0, `${template.id}@${width}: lead starts column 0`)
      if (layout.orientation === 'horizontal') {
        for (const rect of Object.values(layout.nodes)) {
          assert.ok(leadRect.x <= rect.x + EPS, `${template.id}@${width}: lead is leftmost`)
        }
      } else {
        for (const rect of Object.values(layout.nodes)) {
          assert.ok(leadRect.y <= rect.y + EPS, `${template.id}@${width}: lead is topmost`)
        }
      }

      for (const edge of layout.edges) {
        const fromRect = layout.nodes[edge.from]
        const toRect = layout.nodes[edge.to]
        assert.ok(fromRect && toRect, `${template.id}@${width}: ${edge.key} has both cards`)
        assert.ok(!Number.isNaN(edge.fromPoint.x) && !Number.isNaN(edge.fromPoint.y) && !Number.isNaN(edge.toPoint.x) && !Number.isNaN(edge.toPoint.y))
        assertPoint(parsePathStart(edge.path), edge.fromPoint, `${edge.key} path start`)
        assertPoint(parsePathEnd(edge.path), edge.toPoint, `${edge.key} path end`)

        if (layout.orientation === 'horizontal') {
          if (edge.route === 'forward') {
            assertOnCardEdge(edge.fromPoint, fromRect, 'right', `${edge.key} from`)
            assertOnCardEdge(edge.toPoint, toRect, 'left', `${edge.key} to`)
            assert.ok(toRect.x > fromRect.x, `${edge.key} flows left to right`)
          } else if (edge.route === 'back-top' || edge.route === 'back-bottom') {
            assertOnCardEdge(edge.fromPoint, fromRect, 'right', `${edge.key} from`)
            assertOnCardEdge(edge.toPoint, toRect, 'left', `${edge.key} to`)
          } else {
            assert.fail(`unexpected route ${edge.route} in horizontal layout`)
          }
        } else if (edge.route === 'forward') {
          assertOnCardEdge(edge.fromPoint, fromRect, 'bottom', `${edge.key} from`)
          assertOnCardEdge(edge.toPoint, toRect, 'top', `${edge.key} to`)
          assert.ok(toRect.y >= fromRect.y, `${edge.key} flows top to bottom`)
        } else if (edge.route === 'back-right') {
          assertOnCardEdge(edge.fromPoint, fromRect, 'right', `${edge.key} from`)
          assertOnCardEdge(edge.toPoint, toRect, 'right', `${edge.key} to`)
        } else {
          assert.fail(`unexpected route ${edge.route} in vertical layout`)
        }
        assert.ok(!/NaN|undefined/.test(edge.path), `${edge.key} path numeric`)
      }

      // Every forward dependency stays ordered in the selected template.
      for (const edge of template.layout.handoffEdges) {
        if (edge.kind === 'return') continue
        const to = template.roles.find((role) => role.id === edge.to)
        if (to?.lead) continue
        const fromCol = layout.columns.findIndex((column) => column.includes(edge.from))
        const toCol = layout.columns.findIndex((column) => column.includes(edge.to))
        assert.ok(fromCol < toCol, `${template.id}@${width}: ${edge.from}->${edge.to} respects dependency order (${fromCol}->${toCol})`)
      }
    }
  }
})

test('templates keep their own roles and topology instead of reusing one fixed set of people', () => {
  const sizes = STAGE3_TEAM_TEMPLATES.map((template) => template.roles.length)
  assert.deepEqual([...sizes].sort((a, b) => a - b), [4, 5, 6, 7, 7])
  const layouts = STAGE3_TEAM_TEMPLATES.map((template) => buildBoardLayout(template, { width: 1200 }))
  const signatures = new Set(layouts.map((layout) => layout.order.join(',')))
  assert.equal(signatures.size, 5)
  for (let i = 0; i < STAGE3_TEAM_TEMPLATES.length; i += 1) {
    const template = STAGE3_TEAM_TEMPLATES[i]
    const layout = layouts[i]
    assert.equal(Object.keys(layout.nodes).length, template.roles.length)
    assert.equal(layout.edges.length, template.layout.handoffEdges.length)
  }
})

test('dragging nodes keeps every curve endpoint attached to the moved card edge', () => {
  const template = STAGE3_TEAM_TEMPLATES.find((item) => item.id === 'brand-delivery')
  const base = buildBoardLayout(template, { width: 1200 })
  const target = 'copywriter'
  const baseRect = base.nodes[target]
  const moves = { [target]: { dx: 37, dy: 29 } }
  const moved = buildBoardLayout(template, { width: 1200, moves })
  assert.equal(moved.width, base.width, 'world width stays stable while dragging')
  assert.equal(moved.height, base.height, 'world height stays stable while dragging')
  assert.ok(moved.nodes[target].x !== baseRect.x || moved.nodes[target].y !== baseRect.y, 'node moved')
  for (const edge of moved.edges) {
    const fromRect = moved.nodes[edge.from]
    const toRect = moved.nodes[edge.to]
    if (edge.route === 'forward') {
      assertOnCardEdge(edge.fromPoint, fromRect, 'right', `${edge.key} from after move`)
      assertOnCardEdge(edge.toPoint, toRect, 'left', `${edge.key} to after move`)
    } else if (edge.route === 'back-top' || edge.route === 'back-bottom') {
      assertOnCardEdge(edge.fromPoint, fromRect, 'right', `${edge.key} from after move`)
      assertOnCardEdge(edge.toPoint, toRect, 'left', `${edge.key} to after move`)
    }
    assertPoint(parsePathEnd(edge.path), edge.toPoint, `${edge.key} path end after move`)
  }
  // Clamping keeps an extreme move inside the padded world.
  const clamped = buildBoardLayout(template, { width: 1200, moves: { [target]: { dx: 99999, dy: -99999 } } })
  const rect = clamped.nodes[target]
  assert.ok(rect.x + rect.w <= clamped.width - clamped.padding.right + EPS)
  assert.ok(rect.y >= clamped.padding.top - EPS)
})

test('fit, zoom and centered views stay inside the canvas and keep world geometry consistent', () => {
  const layout = buildBoardLayout(STAGE3_TEAM_TEMPLATES[3], { width: 1200 })
  const padding = { top: 68, right: 26, bottom: 96, left: 26 }
  for (const [w, h] of [[1200, 800], [820, 900], [390, 760], [1920, 1080]]) {
    const view = fitView(w, h, layout.width, layout.height, padding)
    assert.ok(view.scale > 0)
    assert.ok(view.x >= padding.left - 0.01, `fit x respects left padding @${w}`)
    assert.ok(view.y >= padding.top - 0.01, `fit y respects top padding @${w}`)
    assert.ok(view.x + layout.width * view.scale <= w - padding.right + 0.01, `fit right @${w}`)
    assert.ok(view.y + layout.height * view.scale <= h - padding.bottom + 0.01, `fit bottom @${w}`)
  }
  const view = { x: 40, y: 30, scale: 0.8 }
  const zoomin = zoomViewAt(view, 200, 150, 1.25)
  assert.ok(Math.abs(zoomin.scale - 1.0) < 1e-9)
  // Zooming around a fixed point keeps the world point under that cursor.
  const wx = (200 - view.x) / view.scale
  const wy = (150 - view.y) / view.scale
  assert.ok(Math.abs((wx * zoomin.scale + zoomin.x) - 200) < 1e-9)
  assert.ok(Math.abs((wy * zoomin.scale + zoomin.y) - 150) < 1e-9)
  assert.ok(clampBoardScale(0.01) >= 0.32 && clampBoardScale(99) <= 2.2)
  const centered = centeredView(layout, 'copywriter', 900, 700, 0.9)
  const rect = layout.nodes.copywriter
  assert.ok(Math.abs(centered.x + (rect.x + rect.w / 2) * centered.scale - 450) < 1e-6)
})

test('node entries derive related pages from role duties and never open a fake page', () => {
  const allPages = new Set(Object.keys(PAGE_TABS))
  for (const template of STAGE3_TEAM_TEMPLATES) {
    for (const role of template.roles) {
      const pages = relatedPagesForRole(role)
      assert.ok(pages.length <= 4)
      const ids = pages.map((page) => page.pageId)
      assert.equal(new Set(ids).size, ids.length)
      for (const page of pages) {
        assert.ok(allPages.has(page.pageId), `${template.id}/${role.id}: ${page.pageId} is a known page contract`)
        assert.equal(page.label, PAGE_TABS[page.pageId])
      }
      assert.ok(shortDuty(role, 42).length <= 42)
      assert.ok(shortDuty(role, 42).length > 0)
      assert.ok(['lead', 'review', 'plan', 'visual', 'writing', 'video', 'general'].includes(roleCategory(role)))
    }
  }
  const ecommerce = STAGE3_TEAM_TEMPLATES.find((template) => template.id === 'ecommerce-launch')
  assert.ok(relatedPagesForRole(ecommerce.roles.find((role) => role.id === 'copywriting')).some((page) => page.pageId === 'titles'))
  assert.ok(relatedPagesForRole(ecommerce.roles.find((role) => role.id === 'detail-layout')).some((page) => page.pageId === 'detail-page'))
  assert.ok(relatedPagesForRole(ecommerce.roles.find((role) => role.id === 'poster-design')).some((page) => page.pageId === 'template-posters'))
  assert.ok(relatedPagesForRole(ecommerce.roles.find((role) => role.id === 'product-planning')).some((page) => page.pageId === 'product-hub'))
  assert.equal(relatedPagesForRole(ecommerce.roles.find((role) => role.id === 'commander')).length, 0)

  const originalWindow = globalThis.window
  try {
    const listeners = []
    const fakeWindow = {
      CustomEvent: class FakeCustomEvent {
        constructor(type, init = {}) {
          this.type = type
          this.detail = init.detail
          this.cancelable = Boolean(init.cancelable)
          this.defaultPrevented = false
        }
        preventDefault() {
          if (this.cancelable) this.defaultPrevented = true
        }
      },
      dispatchEvent(event) {
        listeners.push(event)
        for (const listener of fakeListeners) listener(event)
        return !event.defaultPrevented
      },
    }
    const fakeListeners = []
    globalThis.window = fakeWindow
    assert.equal(openBusinessPage('titles', { roleId: 'copywriter', templateId: 'brand-delivery', source: 'node' }), false)
    assert.equal(listeners.length, 1)
    assert.equal(listeners[0].type, BUSINESS_PAGE_EVENT)
    assert.deepEqual(listeners[0].detail, { pageId: 'titles', roleId: 'copywriter', templateId: 'brand-delivery', source: 'node' })
    const handler = (event) => event.preventDefault()
    fakeListeners.push(handler)
    assert.equal(openBusinessPage('titles', { roleId: 'copywriter', templateId: 'brand-delivery', source: 'node' }), true)
    listeners.length = 0
    fakeListeners.length = 0
    fakeWindow.__no996OpenBusinessPage = (detail) => {
      assert.equal(detail.pageId, 'moments')
      return true
    }
    assert.equal(openBusinessPage('moments', { roleId: 'copywriter', templateId: 'brand-delivery', source: 'detail' }), true)
  } finally {
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
  }
})
