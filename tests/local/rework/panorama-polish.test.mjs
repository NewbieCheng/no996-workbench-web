/**
 * Panorama polish guard: structural command-chain geometry (attached to real
 * card edges, visible through gaps) and real per-department Lucide badges.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const STAGE3 = 'plugins/workbench-brand/src/client/stage3'

const primitivesStub = (() => {
  const Icon = (props) => React.createElement('svg', { 'aria-hidden': 'true', ...props })
  const Modal = ({ open, children }) => (open ? React.createElement('div', { 'data-stub-modal': '' }, children) : null)
  return {
    IconCheckOutlineRegular: Icon,
    IconChevronDownOutlineRegular: Icon,
    IconChevronLeftOutlineRegular: Icon,
    IconChevronRightOutlineRegular: Icon,
    IconCloseOutlineRegular: Icon,
    IconInfoOutlineRegular: Icon,
    IconSearchOutlineRegular: Icon,
    IconWarningOutlineRegular: Icon,
    Modal,
    Tooltip: ({ children }) => children ?? null,
  }
})()

async function loadModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text', '.webp': 'dataurl', '.png': 'dataurl', '.svg': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server', '@deepseek-ai/dsh-client-ui-primitives'],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  const customRequire = (id) => (id === '@deepseek-ai/dsh-client-ui-primitives' ? primitivesStub : require(id))
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(customRequire, module, module.exports)
  return module.exports
}

const html = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))
const panoModel = await loadModule(`${STAGE3}/panorama/panels/model.ts`)
const panorama = await loadModule(`${STAGE3}/panorama/PanoramaCanvas.tsx`)
const deptCard = await loadModule(`${STAGE3}/panorama/panels/PanoramaDeptCard.tsx`)
const organization = await loadModule(`${STAGE3}/organization.ts`)

/** Parse the start/end anchor coordinates of our M/L/C/Q paths. */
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
    assert.ok(nums.length >= 2, `unparseable curve ${d}`)
    end = [nums[nums.length - 2], nums[nums.length - 1]]
  }
  return { start: [Number(m[1]), Number(m[2])], end, rest }
}

const near = (actual, expected, message, epsilon = 0.02) => {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${message}: ${actual} != ${expected}`)
}

function rect(x, y, width, height) {
  return { x: x + width / 2, y, top: y, bottom: y + height, left: x, right: x + width }
}

const SIX_DEPTS = ['dept-biz', 'dept-content', 'dept-visual', 'dept-video', 'dept-product', 'dept-legal']

test('structural baselines connect owner → advisor → dispatcher → six departments at card edges', () => {
  const boss = rect(345, 30, 310, 60)
  const advisor = rect(130, 170, 228, 60)
  const dispatcher = rect(380, 170, 240, 60)
  const depts = new Map(SIX_DEPTS.map((id, index) => [id, rect(40 + index * 130, 330, 110, 90)]))
  const geoms = panoModel.buildEdgeGeoms([], { boss, advisor, dispatcher, departments: depts })

  assert.deepEqual(geoms.map((g) => g.id), [
    'boss->advisor:dispatch',
    'advisor->dispatcher:dispatch',
    'dispatcher->dept-biz:dispatch',
    'dispatcher->dept-content:dispatch',
    'dispatcher->dept-visual:dispatch',
    'dispatcher->dept-video:dispatch',
    'dispatcher->dept-product:dispatch',
    'dispatcher->dept-legal:dispatch',
  ])
  assert.ok(geoms.every((g) => g.active === false), 'synthesized baseline edges are never animated')

  const byId = new Map(geoms.map((g) => [g.id, g]))
  const bossEdge = endpoints(byId.get('boss->advisor:dispatch').d)
  near(bossEdge.start[0], boss.x, 'owner edge starts at bottom center x')
  near(bossEdge.start[1], boss.bottom, 'owner edge starts at the bottom edge, not floating below')
  near(bossEdge.end[0], advisor.x, 'owner edge ends at advisor top center x')
  near(bossEdge.end[1], advisor.top, 'owner edge ends at advisor top edge')

  const command = byId.get('advisor->dispatcher:dispatch')
  assert.equal(command.direction, 'dispatch')
  assert.match(command.d, /^M .+ L .+$/, 'same-tier command connection is a compact direct gap line')
  const gap = endpoints(command.d)
  near(gap.start[0], advisor.right, 'command line starts at advisor right edge')
  near(gap.start[1], advisor.y - 2, 'command line runs just above the card midline')
  near(gap.end[0], dispatcher.left, 'command line ends at dispatcher left edge')
  near(gap.end[1], dispatcher.y - 2, 'command line stays horizontal across the gap')
  assert.ok(gap.start[0] < gap.end[0], 'gap line travels left to right')
  assert.ok(gap.start[0] > advisor.x && gap.end[0] < dispatcher.x, 'line never runs under either card center')
  assert.ok(gap.end[0] - gap.start[0] >= 12, 'gap line has visible length')

  for (const deptId of SIX_DEPTS) {
    const dept = depts.get(deptId)
    const edge = endpoints(byId.get(`dispatcher->${deptId}:dispatch`).d)
    near(edge.start[0], dispatcher.x, `${deptId} starts at dispatcher bottom center`)
    near(edge.start[1], dispatcher.bottom, `${deptId} starts on dispatcher bottom edge`)
    near(edge.end[0], dept.x, `${deptId} ends at department top center`)
    near(edge.end[1], dept.top, `${deptId} ends on department top edge`)
  }
})

test('real edges keep active highlight, dedupe, opposite horizontal lanes, and valid report/handoff boundaries', () => {
  const boss = rect(345, 30, 310, 60)
  const advisor = rect(130, 170, 228, 60)
  const dispatcher = rect(380, 170, 240, 60)
  const depts = new Map(SIX_DEPTS.map((id, index) => [id, rect(40 + index * 130, 330, 110, 90)]))
  const geoms = panoModel.buildEdgeGeoms([
    { id: 'real-ba', fromId: 'boss', toId: 'advisor', direction: 'dispatch', active: true },
    { id: 'real-ad-1', fromId: 'advisor', toId: 'dispatcher', direction: 'dispatch', active: false },
    { id: 'real-ad-2', fromId: 'advisor', toId: 'dispatcher', direction: 'dispatch', active: true },
    { id: 'real-ad-back', fromId: 'dispatcher', toId: 'advisor', direction: 'report', active: true },
    { id: 'real-disc', fromId: 'dispatcher', toId: 'dept-biz', direction: 'dispatch', active: true },
    { id: 'real-report', fromId: 'dept-content', toId: 'advisor', direction: 'report', active: true },
    { id: 'real-handoff', fromId: 'dept-biz', toId: 'dept-visual', direction: 'handoff', active: true },
    { id: 'ghost', fromId: 'boss', toId: 'ghost', direction: 'dispatch', active: true },
  ], { boss, advisor, dispatcher, departments: depts })

  const ids = geoms.map((g) => g.id)
  assert.equal(new Set(ids).size, ids.length, 'no duplicate lines for duplicate real edges')
  assert.equal(ids.filter((id) => id === 'advisor->dispatcher:dispatch').length, 1)
  assert.equal(ids.filter((id) => id === 'dispatcher->advisor:report').length, 1)
  const byId = new Map(geoms.map((g) => [g.id, g]))
  assert.equal(byId.get('boss->advisor:dispatch').active, true, 'real boss→advisor active flag wins')
  assert.equal(byId.get('advisor->dispatcher:dispatch').active, true, 'active duplicate wins over earlier inactive duplicate')
  assert.equal(byId.get('dispatcher->advisor:report').active, true)
  assert.equal(byId.get('dispatcher->dept-biz:dispatch').active, true)
  assert.equal(byId.get('dispatcher->dept-content:dispatch').active, false, 'only real active dispatches animate')
  assert.equal(byId.get('dept-content->advisor:report').active, true)
  assert.equal(byId.get('dept-biz->dept-visual:handoff').active, true)

  const forward = endpoints(byId.get('advisor->dispatcher:dispatch').d)
  const backward = endpoints(byId.get('dispatcher->advisor:report').d)
  near(forward.start[0], advisor.right, 'dispatch lane starts at advisor right edge')
  near(forward.end[0], dispatcher.left, 'dispatch lane ends at dispatcher left edge')
  near(forward.start[1], advisor.y - 2, 'dispatch lane at upper offset')
  near(backward.start[0], dispatcher.left, 'report lane starts at dispatcher left edge')
  near(backward.end[0], advisor.right, 'report lane ends at advisor right edge')
  near(backward.start[1], dispatcher.y + 2, 'report lane at lower offset')
  assert.notEqual(forward.start[1], backward.start[1], 'opposite horizontal lanes stay visibly parallel')
  for (const lane of [forward, backward]) {
    assert.ok(lane.start[0] >= advisor.right - 0.01 && lane.start[0] <= dispatcher.left + 0.01)
    assert.ok(lane.end[0] >= advisor.right - 0.01 && lane.end[0] <= dispatcher.left + 0.01)
  }

  const report = endpoints(byId.get('dept-content->advisor:report').d)
  const content = depts.get('dept-content')
  near(report.start[0], content.x, 'department report starts at top center')
  near(report.start[1], content.top, 'department report starts at the department top edge')
  near(report.end[0], advisor.x, 'department report ends at advisor bottom center')
  near(report.end[1], advisor.bottom, 'department report ends at advisor bottom edge')

  const handoff = endpoints(byId.get('dept-biz->dept-visual:handoff').d)
  const biz = depts.get('dept-biz')
  const visual = depts.get('dept-visual')
  near(handoff.start[0], biz.x, 'handoff starts at source top center')
  near(handoff.start[1], biz.top, 'handoff starts at top edge')
  near(handoff.end[0], visual.x, 'handoff ends at target top center')
  near(handoff.end[1], visual.top, 'handoff ends at target top edge')
  assert.match(byId.get('dept-biz->dept-visual:handoff').d, / Q /, 'handoff keeps compact arc')
})

test('geometry stays attached across 1024-width, tall-board and stacked/narrow layouts without NaN', () => {
  // Wide + tall desktop: the vertical gaps grow, cards stay equal width.
  const layouts = [
    {
      name: 'wide-tall',
      boss: rect(400, 40, 310, 60),
      advisor: rect(140, 240, 240, 64),
      dispatcher: rect(400, 240, 240, 64),
      depts: new Map(SIX_DEPTS.map((id, i) => [id, rect(30 + i * 135, 520, 110, 120)])),
    },
    {
      name: '1024-three-column',
      boss: rect(300, 30, 310, 60),
      advisor: rect(100, 170, 240, 60),
      dispatcher: rect(360, 170, 240, 60),
      depts: new Map(SIX_DEPTS.map((id, i) => [id, rect(25 + (i % 3) * 215, 360 + Math.floor(i / 3) * 130, 180, 110)])),
    },
    {
      name: 'narrow-stacked-command',
      boss: rect(90, 30, 240, 60),
      advisor: rect(75, 160, 240, 58),
      dispatcher: rect(75, 290, 240, 58),
      depts: new Map(SIX_DEPTS.map((id, i) => [id, rect(20 + (i % 2) * 180, 430 + Math.floor(i / 2) * 120, 150, 95)])),
    },
  ]
  for (const layout of layouts) {
    const geoms = panoModel.buildEdgeGeoms([], {
      boss: layout.boss, advisor: layout.advisor, dispatcher: layout.dispatcher, departments: layout.depts,
    })
    assert.equal(geoms.length, 8, `${layout.name}: owner+command+six departments`)
    assert.ok(geoms.every((g) => !/NaN|undefined|Infinity/.test(g.d)), `${layout.name}: finite path coordinates`)
    const byId = new Map(geoms.map((g) => [g.id, g]))
    const owner = endpoints(byId.get('boss->advisor:dispatch').d)
    near(owner.start[1], layout.boss.bottom, `${layout.name}: owner starts at bottom edge`, 0.01)
    near(owner.end[1], layout.advisor.top, `${layout.name}: owner ends at advisor top`, 0.01)
    const command = byId.get('advisor->dispatcher:dispatch')
    const line = endpoints(command.d)
    if (layout.name === 'narrow-stacked-command') {
      assert.match(command.d, / C /, 'stacked command cards use vertical connected curve')
      near(line.start[0], layout.advisor.x, 'stacked command starts at advisor x')
      near(line.start[1], layout.advisor.bottom, 'stacked command starts at advisor bottom edge')
      near(line.end[0], layout.dispatcher.x, 'stacked command ends at dispatcher x')
      near(line.end[1], layout.dispatcher.top, 'stacked command ends at dispatcher top edge')
    } else {
      assert.match(command.d, / L /, `${layout.name}: side-by-side command cards use gap lane`)
      near(line.start[0], layout.advisor.right, `${layout.name}: command starts at advisor right edge`)
      near(line.end[0], layout.dispatcher.left, `${layout.name}: command ends at dispatcher left edge`)
      assert.ok(line.end[0] - line.start[0] > 0)
    }
    for (const deptId of SIX_DEPTS) {
      const dept = layout.depts.get(deptId)
      const geo = byId.get(`dispatcher->${deptId}:dispatch`)
      assert.ok(geo, `${layout.name}: ${deptId} has a structural line`)
      const edge = endpoints(geo.d)
      near(edge.start[0], layout.dispatcher.x, `${layout.name}: ${deptId} starts at dispatcher x`, 0.01)
      near(edge.start[1], layout.dispatcher.bottom, `${layout.name}: ${deptId} starts at dispatcher bottom`, 0.01)
      near(edge.end[0], dept.x, `${layout.name}: ${deptId} ends at department top center`, 0.01)
      near(edge.end[1], dept.top, `${layout.name}: ${deptId} ends on department top edge`, 0.01)
    }
  }
})

test('six departments render six distinct real Lucide SVG icons and never the Chinese badge glyph', () => {
  const expected = {
    'dept-biz': 'briefcase',
    'dept-content': 'pen-line',
    'dept-visual': 'palette',
    'dept-video': 'clapperboard',
    'dept-product': 'package',
    'dept-legal': 'shield-check',
  }
  const seenIcons = new Set()
  for (const dept of organization.WORK_DEPARTMENTS) {
    const badgeChar = dept.badgeChar
    assert.ok(badgeChar, 'snapshot type/data keeps the legacy badge field')
    const card = html(deptCard.PanoramaDeptCard, {
      dept: { ...dept, memberRoleIds: [] },
      agents: [],
      collapsed: false,
      focusedRoleId: '',
      onToggle: () => {},
      onOpenSkills: () => {},
      onSelectRole: () => {},
    })
    assert.ok(card.includes(`data-pano-dept-icon="${dept.id}"`), `${dept.id} icon hook`)
    const badge = card.match(/<span[^>]*class="no996-pano__deptBadge"[^>]*>(.*?)<\/span>/s)
    assert.ok(badge, `${dept.id} badge present`)
    const inner = badge[1]
    assert.match(inner, /^<svg[^>]*>/, `${dept.id} badge contains a real SVG, not text`)
    assert.match(inner, /<svg[^>]*aria-hidden="true"/, `${dept.id} SVG is aria-hidden`)
    const lucide = inner.match(/lucide-([a-z0-9-]+)/)
    assert.equal(lucide?.[1], expected[dept.id], `${dept.id} uses its unique semantic icon`)
    seenIcons.add(lucide[1])
    assert.equal(inner.replace(/<[^>]+>/g, '').trim(), '', `${dept.id} badge has no text content`)
    assert.equal(inner.includes(badgeChar), false, `${dept.id} badge does not render badgeChar`)
    assert.equal(card.includes(`>${badgeChar}</span>`), false)
    assert.ok(card.includes('--dept-accent:'), `${dept.id} keeps accent colour variable`)
  }
  assert.equal(seenIcons.size, 6, 'all six departments remain independently distinguishable')

  const sixDepartments = organization.WORK_DEPARTMENTS.map((dept) => ({ ...dept, memberRoleIds: [] }))
  const view = html(panorama.PanoramaCanvas, {
    snapshot: {
      source: 'demo',
      scenarioTitle: '六部门待命',
      ownerTitle: '总控',
      advisor: { name: '总参谋', statusText: '在岗待命', active: false },
      dispatcher: { name: '调度员', statusText: '在岗待命', active: false },
      kpi: {
        departmentsCount: 6, rolesCount: 0, knowledgeAssets: 0, pendingReviews: 0,
        runningCount: 0, completedCount: 0, connectedSources: 0, totalSources: 0,
      },
      departments: sixDepartments,
      agents: [],
      edges: [],
      reviews: [],
      events: [],
      activityLogs: [],
      recentTasks: [],
    },
    onSelectRole: () => {},
  })
  assert.equal((view.match(/data-pano-dept-icon="/g) ?? []).length, 6)
  assert.equal((view.match(/data-pano-dept-standby=""/g) ?? []).length, 6)
  const badges = [...view.matchAll(/<span[^>]*class="no996-pano__deptBadge"[^>]*>(.*?)<\/span>/gs)]
  assert.equal(badges.length, 6)
  for (const match of badges) {
    assert.ok(match[1].includes('<svg'))
    assert.equal(match[1].replace(/<[^>]+>/g, '').trim(), '')
  }
  for (const icon of Object.values(expected)) assert.ok(view.includes(`lucide-${icon}`), `full panorama includes ${icon}`)
  assert.equal((view.match(/data-pano-edge=/g) ?? []).length, 0, 'SSR has no fabricated measurements before DOM layout')

  const deptSource = read(`${STAGE3}/panorama/panels/PanoramaDeptCard.tsx`)
  assert.equal(deptSource.includes('{dept.badgeChar}'), false)
  for (const token of ['Briefcase', 'PenLine', 'Palette', 'Clapperboard', 'Package', 'ShieldCheck', 'Building2']) {
    assert.ok(deptSource.includes(token), `department icon mapping includes ${token}`)
  }
})
