/**
 * Real Chromium proof for the panorama polish: measured SVG paths attach to
 * actual card edges at 1440/1024/820 and a taller board, the command-tier gap
 * line is visible, active flows only belong to real edges, and each of the six
 * department badges is a distinct aria-hidden Lucide SVG with no text glyph.
 * Screenshots are written under .verify/rework/panorama-polish for review.
 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import test from 'node:test'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'

const root = resolve('.')
const outDir = resolve('.verify/rework/panorama-polish')
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'

const SIX_DEPTS = ['dept-biz', 'dept-content', 'dept-visual', 'dept-video', 'dept-product', 'dept-legal']
const BASE_EDGES = ['boss->advisor:dispatch', 'advisor->dispatcher:dispatch', ...SIX_DEPTS.map((id) => `dispatcher->${id}:dispatch`)]

function endpoints(d) {
  const m = d.match(/^M\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+(.*)$/)
  assert.ok(m, `unparseable path ${d}`)
  const rest = m[3]
  let end
  if (rest.startsWith('L ')) {
    const n = rest.match(/^L\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)$/)
    assert.ok(n, `unparseable L path ${d}`)
    end = [Number(n[1]), Number(n[2])]
  } else {
    const nums = rest.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
    end = [nums[nums.length - 2], nums[nums.length - 1]]
  }
  return { start: [Number(m[1]), Number(m[2])], end, rest }
}

const near = (actual, expected, label, epsilon = 1.05) => {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${label}: ${actual} != ${expected}`)
}

async function measure(page) {
  return page.evaluate(() => {
    const boardEl = document.querySelector('.no996-pano__board')
    const board = boardEl.getBoundingClientRect()
    const rectOf = (el) => {
      if (!el) return null
      const r = el.getBoundingClientRect()
      return {
        left: r.left, right: r.right, top: r.top, bottom: r.bottom,
        width: r.width, height: r.height, cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2,
      }
    }
    const allRects = [...document.querySelectorAll('.no996-pano__board .no996-glass-panel')].map((el) => ({
      cls: el.className, rect: rectOf(el),
    }))
    const deptBadges = [...document.querySelectorAll('[data-pano-dept-icon]')]
    const depts = {}
    const badges = []
    for (const badge of deptBadges) {
      const id = badge.getAttribute('data-pano-dept-icon')
      const card = badge.closest('.no996-pano__deptCard')
      const wrapper = card?.parentElement ?? null
      const icon = badge.querySelector('svg')
      depts[id] = { ref: rectOf(wrapper), card: rectOf(card) }
      badges.push({
        id,
        text: (badge.textContent ?? '').trim(),
        svg: Boolean(icon),
        ariaHidden: icon?.getAttribute('aria-hidden') ?? null,
        lucide: icon?.getAttribute('class') ?? null,
      })
    }
    const svg = document.querySelector('.no996-pano__edges')
    const edges = [...document.querySelectorAll('[data-pano-edge]')].map((g) => {
      const base = g.querySelector('.no996-pano__edgeBase')
      const flow = g.querySelector('.no996-pano__edgeFlow')
      const r = base.getBoundingClientRect()
      const cs = getComputedStyle(base)
      const fs = flow ? getComputedStyle(flow) : null
      return {
        id: g.getAttribute('data-pano-edge'),
        direction: g.getAttribute('data-pano-edge-direction'),
        active: g.getAttribute('data-pano-edge-active') === 'true',
        d: base.getAttribute('d'),
        flow: Boolean(flow),
        bbox: { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height },
        stroke: cs.stroke,
        strokeWidth: cs.strokeWidth,
        opacity: cs.opacity,
        flowAnimation: fs?.animationName ?? null,
        flowStroke: fs?.stroke ?? null,
      }
    })
    return {
      board: rectOf(boardEl),
      svg: { rect: rectOf(svg), width: svg.getAttribute('width'), height: svg.getAttribute('height'), viewBox: svg.getAttribute('viewBox') },
      boss: rectOf(document.querySelector('.no996-pano__ownerOrbit')),
      bossCard: rectOf(document.querySelector('.no996-pano__bossCard')),
      advisor: rectOf(document.querySelector('[data-pano-node="advisor"]')),
      advisorCard: rectOf(document.querySelector('[data-pano-node="advisor"] .no996-glass-panel')),
      dispatcher: rectOf(document.querySelector('[data-pano-node="dispatcher"]')),
      dispatcherCard: rectOf(document.querySelector('[data-pano-node="dispatcher"] .no996-glass-panel')),
      depts,
      badges,
      edges,
      allRects,
    }
  })
}

function assertAttached(state, edge, from, to, label, kind = 'vertical') {
  assert.ok(edge, `${label}: edge exists`)
  const { start, end } = endpoints(edge.d)
  const absStart = [state.board.left + start[0], state.board.top + start[1]]
  const absEnd = [state.board.left + end[0], state.board.top + end[1]]
  if (kind === 'gap') {
    near(absStart[0], from.right, `${label}: start x at left card right edge`)
    near(absEnd[0], to.left, `${label}: end x at right card left edge`)
    near(absStart[1], from.cy - 2, `${label}: start y just above center`)
    near(absEnd[1], to.cy - 2, `${label}: end y just above center`)
    assert.ok(end[0] - start[0] > 2, `${label}: positive visible gap travel`)
  } else if (kind === 'down') {
    near(absStart[0], from.cx, `${label}: start x at source center`)
    near(absStart[1], from.bottom, `${label}: start y on source bottom edge`)
    near(absEnd[0], to.cx, `${label}: end x at target center`)
    near(absEnd[1], to.top, `${label}: end y on target top edge`)
  } else if (kind === 'up') {
    near(absStart[0], from.cx, `${label}: start x at source center`)
    near(absStart[1], from.top, `${label}: start y on source top edge`)
    near(absEnd[0], to.cx, `${label}: end x at target center`)
    near(absEnd[1], to.bottom, `${label}: end y on target bottom edge`)
  }
}

function assertGeometry(state, label, live) {
  assert.ok(state.board && state.svg.rect, `${label}: board and SVG measured`)
  for (const key of ['boss', 'bossCard', 'advisor', 'advisorCard', 'dispatcher', 'dispatcherCard']) {
    assert.ok(state[key]?.width > 10 && state[key]?.height > 10, `${label}: ${key} measured`)
  }
  near(state.boss.cx, state.bossCard.cx, `${label}: owner ref matches owner card center`, 2)
  near(state.boss.bottom, state.bossCard.bottom + 1.5, `${label}: owner border wraps card`, 2.2)
  near(state.advisor.left, state.advisorCard.left, `${label}: advisor ref matches card`, 1.5)
  near(state.dispatcher.right, state.dispatcherCard.right, `${label}: dispatcher ref matches card`, 1.5)

  const byId = new Map(state.edges.map((edge) => [edge.id, edge]))
  for (const id of BASE_EDGES) assert.ok(byId.has(id), `${label}: ${id} present in DOM`)
  assert.ok(state.edges.every((edge) => !/NaN|undefined|Infinity/.test(edge.d)), `${label}: finite path data`)

  const bossEdge = byId.get('boss->advisor:dispatch')
  assertAttached(state, bossEdge, state.boss, state.advisor, `${label}: owner→advisor`, 'down')

  const command = byId.get('advisor->dispatcher:dispatch')
  assertAttached(state, command, state.advisor, state.dispatcher, `${label}: advisor→dispatcher`, 'gap')
  const gap = state.dispatcher.left - state.advisor.right
  assert.ok(gap > 2, `${label}: real gap between command cards (${gap}px)`)
  assert.match(command.d, / L /, `${label}: command line is direct gap stroke`)
  assert.notEqual(command.stroke, 'none', `${label}: command base stroke is painted`)
  assert.notEqual(command.opacity, '0', `${label}: command base stroke opacity is visible`)
  const commandPathLength = command.d
  assert.ok(commandPathLength.includes('L '), `${label}: command path has explicit segment`)
  const commandBBox = command.bbox
  // The SVG is below cards but above the board; the straight segment lies wholly in the 12px gap.
  assert.ok(commandBBox.width >= gap - 2.5, `${label}: command path visible width ${commandBBox.width} covers gap ${gap}`)
  near(commandBBox.left, state.advisor.right, `${label}: command path bbox starts at advisor edge`, 1.6)
  near(commandBBox.right, state.dispatcher.left, `${label}: command path bbox ends at dispatcher edge`, 1.6)
  const mid = {
    x: (state.advisor.right + state.dispatcher.left) / 2,
    y: (state.advisor.cy + state.dispatcher.cy) / 2 - 2,
  }
  const covered = state.allRects.some(({ rect }) => mid.x >= rect.left && mid.x <= rect.right && mid.y >= rect.top && mid.y <= rect.bottom)
  assert.equal(covered, false, `${label}: command gap midpoint is not covered by any card`)

  const dispatcherCenter = state.dispatcher
  for (const id of SIX_DEPTS) {
    const dept = state.depts[id]
    assert.ok(dept?.ref && dept?.card, `${label}: ${id} card measured`)
    near(dept.ref.left, dept.card.left, `${label}: ${id} wrapper/card aligned`, 1.5)
    near(dept.ref.top, dept.card.top, `${label}: ${id} wrapper/card top aligned`, 1.5)
    near(dept.ref.bottom, dept.card.bottom, `${label}: ${id} wrapper/card bottom aligned`, 1.5)
    assertAttached(state, byId.get(`dispatcher->${id}:dispatch`), dispatcherCenter, dept.ref, `${label}: dispatcher→${id}`, 'down')
  }

  if (live) {
    assert.ok(state.edges.length >= 15, `${label}: live real edges rendered`)
    for (const id of SIX_DEPTS) {
      const dept = state.depts[id]
      const report = state.edges.find((edge) => edge.id === `dept-${id.split('-')[1]}->advisor:report` || edge.id === `${id}->advisor:report`)
      assertAttached(state, report, dept.ref, state.advisor, `${label}: ${id}→advisor report`, 'up')
    }
    const advisorReport = state.edges.find((edge) => edge.id === 'advisor->boss:report')
    assertAttached(state, advisorReport, state.advisor, state.boss, `${label}: advisor→owner report`, 'up')
    assert.equal(bossEdge.active, true, `${label}: real owner→advisor edge is active`)
    assert.equal(command.active, true, `${label}: real advisor→dispatcher edge is active`)
    assert.equal(bossEdge.flow, true, `${label}: active owner edge has flow overlay`)
    assert.equal(command.flow, true, `${label}: active command edge has flow overlay`)
    assert.notEqual(bossEdge.flowAnimation, 'none', `${label}: active flow animation is live`)
    const staticReal = state.edges.find((edge) => edge.id === 'dispatcher->dept-video:dispatch')
    assert.ok(staticReal, `${label}: idle department real edge still exists`)
    assert.equal(staticReal.flow, false, `${label}: only genuinely active edges animate`)
    for (const edge of state.edges) {
      assert.equal(edge.flow, edge.active, `${label}: ${edge.id} flow follows real active flag`)
      if (edge.flow) assert.notEqual(edge.flowStroke, 'none', `${label}: ${edge.id} flow stroke painted`)
    }
  } else {
    assert.equal(state.edges.length, 8, `${label}: baseline draw is owner+command+six departments only`)
    for (const edge of state.edges) {
      assert.equal(edge.active, false, `${label}: ${edge.id} baseline stays static`)
      assert.equal(edge.flow, false, `${label}: ${edge.id} baseline has no animation overlay`)
    }
  }

  assert.equal(state.badges.length, 6, `${label}: six department badges`)
  const iconNames = new Set()
  for (const badge of state.badges) {
    assert.equal(badge.text, '', `${label}: ${badge.id} has no text glyph in badge`)
    assert.equal(badge.svg, true, `${label}: ${badge.id} uses real SVG`)
    assert.equal(badge.ariaHidden, 'true', `${label}: ${badge.id} SVG aria-hidden`)
    const name = badge.lucide?.match(/lucide-([a-z0-9-]+)/)
    assert.ok(name, `${label}: ${badge.id} has a Lucide glyph class (${badge.lucide})`)
    iconNames.add(name[1])
    assert.equal(/[\u3400-\u9fff]/.test(badge.text), false, `${label}: ${badge.id} badge has no Chinese glyph text`)
  }
  assert.equal(iconNames.size, 6, `${label}: six unique department glyphs`)
  assert.deepEqual([...iconNames].sort(), ['briefcase', 'clapperboard', 'package', 'palette', 'pen-line', 'shield-check'])
}

test('real Chromium: panorama edges attach at card boundaries and six Lucide badges render without text glyphs', async (t) => {
  if (!existsSync(CHROME_PATH)) {
    t.skip(`Chrome not found at ${CHROME_PATH}`)
    return
  }
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })
  const entry = resolve(outDir, 'entry.tsx')
  const toImport = (relative) => resolve(root, relative).replace(/\\/g, '/')
  writeFileSync(entry, `
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { PanoramaCanvas } from ${JSON.stringify(toImport('plugins/workbench-brand/src/client/stage3/panorama/PanoramaCanvas.tsx'))}
import { buildLiveOrchestrationSnapshot } from ${JSON.stringify(toImport('plugins/workbench-brand/src/client/stage3/orchestration/liveAdapter.ts'))}

const roles = [
  { id: 'lead', name: '团队主管', lead: true, presetId: 'no996-team-lead' },
  { id: 'member-text', name: '文案专员', presetId: 'no996-text' },
  { id: 'member-visual', name: '视觉专员', presetId: 'no996-image' },
  { id: 'member-video', name: '剪辑师', presetId: 'openfilm-video-editing' },
  { id: 'member-product', name: '策划专员', presetId: 'no996-text' },
  { id: 'member-biz', name: '商务专员', presetId: 'no996-text', duty: '渠道合作提案' },
  { id: 'member-review', name: '独立审核', reviewer: true, presetId: 'no996-review' },
]
const boundMembers = Object.fromEntries(roles.filter((role) => !role.lead).map((role) => [role.id, { id: role.id, label: role.name, agentPreset: role.presetId }]))
const tasks = [
  { id: 't-run', subject: '上新文案初稿', status: 'in_progress', ownerId: 'member-text', revision: 2 },
  { id: 't-blocked', subject: '主视觉海报', status: 'blocked', ownerId: 'member-visual', blockedBy: ['t-run'] },
  { id: 't-wait', subject: '发布前合规审核', status: 'waiting', ownerId: 'member-review' },
  { id: 't-done', subject: '渠道合作提案', status: 'completed', ownerId: 'member-biz' },
]
const live = buildLiveOrchestrationSnapshot({
  template: null, roles, boundMembers, tasks, runningSessionIds: ['member-text'],
  rootSessionId: 'root-1', architectureName: '图文协作',
})
const baseline = {
  ...live,
  edges: [], agents: [], reviews: [], events: [], activityLogs: [], recentTasks: [],
  advisor: { name: '总参谋', statusText: '在岗待命', active: false },
  dispatcher: { name: '调度员', statusText: '在岗待命', active: false },
  kpi: { ...live.kpi, rolesCount: 0, runningCount: 0, completedCount: 0, pendingReviews: 0 },
}
window.__mount = (kind) => {
  if (window.__root) window.__root.unmount()
  const root = createRoot(document.getElementById('root'))
  window.__root = root
  root.render(React.createElement(PanoramaCanvas, {
    snapshot: kind === 'baseline' ? baseline : live,
    storageKey: 'no996:polish-browser',
    onSelectRole: () => {},
  }))
}
window.__unmount = () => { if (window.__root) window.__root.unmount(); window.__root = null }
`)
  const built = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: 'chrome110',
    jsx: 'automatic',
    loader: { '.css': 'text', '.webp': 'dataurl', '.png': 'dataurl', '.svg': 'text' },
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [{
      name: 'stub-primitives',
      setup(builder) {
        builder.onResolve({ filter: /^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path: 'primitives', namespace: 'stub' }))
        builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
          loader: 'js',
          contents: [
            'const Icon = () => null',
            'export const IconCheckOutlineRegular = Icon',
            'export const IconChevronDownOutlineRegular = Icon',
            'export const IconChevronLeftOutlineRegular = Icon',
            'export const IconChevronRightOutlineRegular = Icon',
            'export const IconCloseOutlineRegular = Icon',
            'export const IconInfoOutlineRegular = Icon',
            'export const IconSearchOutlineRegular = Icon',
            'export const IconWarningOutlineRegular = Icon',
            'export const Modal = ({ children }) => children ?? null',
            'export const Tooltip = ({ children }) => children ?? null',
          ].join('\n'),
        }))
      },
    }],
    logLevel: 'silent',
  })

  const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error?.stack || String(error)))
  const html = [
    '<!doctype html><html><head><meta charset="utf-8"><style>',
    ':root { --s3-base:#f4f6fa; --s3-surface:#ffffff; --s3-surface-2:#f8fafc; --s3-ink:#0f172a; --s3-ink-2:#475569; --s3-ink-3:#8391a7; --s3-border:#dbe2ea; --s3-accent:#4f46e5; --s3-accent-soft:#eef2ff; }',
    '*, *::before, *::after { box-sizing: border-box; }',
    'html, body, #root { width: 100%; height: 100%; margin: 0; }',
    'body { font-family: "Segoe UI", "Microsoft YaHei", sans-serif; background: #eef1f6; color: var(--s3-ink); }',
    '</style></head><body><div id="root"></div></body></html>',
  ].join('')
  try {
    await page.route('http://127.0.0.1/', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }))
    await page.goto('http://127.0.0.1/')
    await page.addScriptTag({ content: built.outputFiles[0].text })

    const mount = async (kind, width, height) => {
      await page.setViewportSize({ width, height })
      await page.evaluate((k) => window.__mount(k), kind)
      await page.locator('.no996-pano__board').waitFor()
      await page.waitForFunction(() => document.querySelectorAll('[data-pano-edge]').length >= 8)
      // Let ResizeObserver + requestAnimationFrame measurement settle after layout.
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await page.waitForTimeout(120)
      const state = await measure(page)
      assert.ok(state.edges.length >= 8, `${kind}@${width}x${height}: paths mounted`)
      return state
    }

    // 1) Clean structural baseline at standard desktop: only grey edges, no animation.
    let state = await mount('baseline', 1440, 900)
    assertGeometry(state, 'baseline@1440x900', false)
    await page.screenshot({ path: resolve(outDir, 'panorama-baseline-1440x900.png') })

    // 2) Real live projection at standard desktop: genuine edges/flows + six Lucide badges.
    state = await mount('live', 1440, 900)
    assertGeometry(state, 'live@1440x900', true)
    await page.screenshot({ path: resolve(outDir, 'panorama-live-1440x900.png') })

    // 3) 1024 container: still attached; no broken/floating curves.
    state = await mount('live', 1024, 900)
    assertGeometry(state, 'live@1024x900', true)
    await page.screenshot({ path: resolve(outDir, 'panorama-live-1024x900.png') })

    // 4) 1024 baseline also proves synthesized idle lines remain attached.
    state = await mount('baseline', 1024, 900)
    assertGeometry(state, 'baseline@1024x900', false)

    // 5) 820 narrow: grid wraps; lines still meet real card edges.
    state = await mount('baseline', 820, 1100)
    assertGeometry(state, 'baseline@820x1100', false)
    await page.screenshot({ path: resolve(outDir, 'panorama-baseline-820x1100.png') })

    // 6) Taller board on desktop: larger vertical gaps remain connected and readable.
    state = await mount('live', 1440, 1120)
    assertGeometry(state, 'live@1440x1120', true)
    await page.screenshot({ path: resolve(outDir, 'panorama-live-1440x1120.png') })

    await page.evaluate(() => window.__unmount())
    assert.deepEqual(errors, [], 'no browser runtime errors')
  } finally {
    await browser.close()
  }
})
