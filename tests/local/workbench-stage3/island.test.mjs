// Stage-3 step-06 static + pure-helper tests for the ported first-version 3D island.
// Node only: do NOT import `three`/React or the TSX entry here (three is installed
// and built by the lead later). Helper modules are pure TypeScript.
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const islandDir = join(root, 'plugins/workbench-brand/src/client/stage3/island')

const SOURCE_COMMIT = '9b985296230aa0612e97eaaad372128b56e18cb9'
const SOURCE_DIR = 'src/features/home/island'

// SHA-256 of the raw blobs from `git show <SOURCE_COMMIT>:src/features/home/island/<file>`
// (LF line endings; the `.verify` copies had CRLF for text files, WebP hashes match both).
const ORIGINAL_SHA256 = {
  'Island.tsx': 'bc44fd7277f775704cf9afc653dfd7142fef076d7d8b85fdf3a9fbb404be0425',
  'LICENSE': '88a2aa989fcc9c7d09bd213ca2e51cca8ea8da4b41a3fdf993be06aea3013705',
  'appearance.ts': '684b08bc08d7ea23d5c26651ecfd7459b77237fd6989d637986e007e62738d2f',
  'blueprint.ts': '2d023bda75f366c12b7464b2681eb229923134c332c03669ebe8e4d64704df43',
  'buildings.ts': '764f6d4ca25a3b7783f3a55b5de4c990fb57d6da3a59e3d8ad4d665fee412204',
  'characters.ts': 'eef23e23461158307ad886acacc40f0f8d38c9725302c202f9e81680b841669f',
  'environment.ts': '5a03a80908aeb43e3859ac0eb10e0c3606644c55b110913028f6f14ead2737b2',
  'island.css': '9ba4ec7cc42fd4d7fc94ca77b6f38008f387983ac05dd777f7fd8a7e90805f96',
  'model.ts': '6e239afa0fc813c5c2ba401e77e2357bd368cacb798a1f8d14173316ee71c1cd',
  'palette.ts': '7b1c1910f21bf934ce33c4b003c430745576dea2a6b26351c57d5837f749bb8d',
  'scenery.ts': 'c1e89b59d10feced4347da9df4d60d8fbec255c5f6f44bc9fb44f1b0ab2df346',
  'stage.ts': '2e9c70d5c8bfa7be68c26317a97f6765ae2c580ab059b8ef54dc1913ee643029',
  'tall-night.webp': '9d42d2797a2d73b9e06d9832c9a020883db80a36ee020f437363ff2de3a56719',
  'tall.webp': '221beefd77c4277ceb67fbd83a21041a3a4d2e127c26e8785e01e423bc542575',
  'terrain.ts': 'b9f3753be59aa45a474aea46ab153c906e2595cc01381794c1abaa035ec4d417',
  'voxels.ts': '2b7890cb743167b200c6ff68b6764227e9252e31ab0e516931ead8e439cc7dbb',
  'wide-night.webp': '9fd9b6af79a5ed00f4961fb17f49ce5666be5a698706ed2686b1dc253a61b737',
  'wide.webp': '4b28eae5f1a756746ef74079ee48bd9c1b317e7e935b4ee0e0c45491a33d46e6',
}

const ORIGINAL_FILES = Object.keys(ORIGINAL_SHA256).sort()
// Approved minimal diff (docs/rework/06-island.md P0): visibility-aware drawing
// in characters.ts, character-free fallback stills/visible-tag projection in
// stage.ts, filtered tags/static note in Island.tsx, and fallback/static-note
// CSS in island.css. Original hashes stay above as provenance; any further
// change must be explicitly approved by updating APPROVED_DIFF_SHA256.
const APPROVED_DIFF_SHA256 = {
  'Island.tsx': 'f0a04288c5c1db8b0ae849804789cf7f5b9396d1aea6d5f799a9d53fa924f465',
  'characters.ts': '38f490dd8a02d45aad7d19e811b2187066a6c40f42632fa7024272dd18765bd3',
  'island.css': '11e5f2a0529b6dae1ffb982040e7f7a793f39b3adced6441a9d5f14101d64ed1',
  'stage.ts': '0733984856631bdcd5bfa15c40631ddca4b536c2c0200fa2483d18a0f8b4e90c',
}
const APPROVED_DIFF_FILES = Object.keys(APPROVED_DIFF_SHA256).sort()
const UNCHANGED_FILES = ORIGINAL_FILES.filter(name => !APPROVED_DIFF_FILES.includes(name) && name !== 'environment.ts')
const WEBP_HASHES = {
  'wide.webp': '4b28eae5f1a756746ef74079ee48bd9c1b317e7e935b4ee0e0c45491a33d46e6',
  'wide-night.webp': '9fd9b6af79a5ed00f4961fb17f49ce5666be5a698706ed2686b1dc253a61b737',
  'tall.webp': '221beefd77c4277ceb67fbd83a21041a3a4d2e127c26e8785e01e423bc542575',
  'tall-night.webp': '9d42d2797a2d73b9e06d9832c9a020883db80a36ee020f437363ff2de3a56719',
}
// Character-free stills derived in this round from the same licensed first-
// version scene/camera extents with the Characters mesh omitted. They are new
// files; the four original baked-resident WebPs above remain byte-identical
// source evidence and are never imported/displayed by stage.ts.
const DERIVED_EMPTY_WEBP_HASHES = {
  'tall-empty-night.webp': 'c0dc3d667660d59c861b7f081f0fe0f1ee15c4da1803abf0cf9af1107012d7ca',
  'tall-empty.webp': '54fc7d75644ac31d7a811451c48cf8843f759e8a3ea51d3a7f79fe67b1713130',
  'wide-empty-night.webp': '8b29076c3d69f125f6fa162732ed167109c961ba427914d0af3da0c17667cce7',
  'wide-empty.webp': '57035fa17d3b3c95a184efc25b3232f4ea6d806287201529241bb53395adfbca',
}
const LOCAL_ADAPTER_FILES = ['daylight.ts', 'runtime.ts', 'seating.ts']

const sha256 = data => createHash('sha256').update(data).digest('hex')
const read = name => readFileSync(join(islandDir, name), 'utf8')
const hashFile = name => sha256(readFileSync(join(islandDir, name)))

const seating = await import(pathToFileURL(join(islandDir, 'seating.ts')).href)
const daylightMod = await import(pathToFileURL(join(islandDir, 'daylight.ts')).href)

describe('island file inventory and provenance', () => {
  test('all 18 source files exist with exact case plus local adapter modules and derived empty stills', () => {
    const actual = readdirSync(islandDir).filter(name => statSync(join(islandDir, name)).isFile()).sort()
    const expected = [...ORIGINAL_FILES, ...LOCAL_ADAPTER_FILES, ...Object.keys(DERIVED_EMPTY_WEBP_HASHES)].sort()
    assert.deepEqual(actual, expected)
    for (const name of ORIGINAL_FILES) {
      assert.equal(existsSync(join(islandDir, name)), true, `${name} missing`)
      assert.ok(statSync(join(islandDir, name)).size > 0, `${name} empty`)
    }
  })

  test('LICENSE is byte-identical to the original MIT license and keeps attribution', () => {
    assert.equal(hashFile('LICENSE'), ORIGINAL_SHA256.LICENSE)
    const license = read('LICENSE')
    assert.match(license, /^MIT License\n\nCopyright \(c\) 2026 huxint\n/)
    assert.match(license, /Permission is hereby granted, free of charge/)
    assert.match(license, /THE SOFTWARE IS PROVIDED "AS IS"/)
    const stage = read('stage.ts')
    assert.match(stage, /Adapted from huxint\/dsh-team's Tideline Atelier \(MIT, see LICENSE\)\./)
  })

  test('four WebP backgrounds match the original SHA-256 values', () => {
    for (const [name, hash] of Object.entries(WEBP_HASHES)) {
      assert.equal(hashFile(name), hash, `${name} changed`)
      // sanity: valid RIFF/WEBP container
      const bytes = readFileSync(join(islandDir, name))
      assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF')
      assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP')
    }
  })

  test('derived character-free stills are valid WebP files with recorded hashes, separate from originals', () => {
    for (const [name, hash] of Object.entries(DERIVED_EMPTY_WEBP_HASHES)) {
      assert.equal(hashFile(name), hash, `${name} changed`)
      assert.equal(Object.values(WEBP_HASHES).includes(hash), false, `${name} must not reuse a baked-resident original`)
      const bytes = readFileSync(join(islandDir, name))
      assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF')
      assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP')
      assert.ok(bytes.length > 10_000, `${name} too small to be a rendered still`)
    }
  })

  test('every untouched core/model/CSS file is byte-identical to the first version', () => {
    for (const name of UNCHANGED_FILES) {
      assert.equal(hashFile(name), ORIGINAL_SHA256[name], `${name} must stay byte-identical to ${SOURCE_COMMIT}:${SOURCE_DIR}/${name}`)
    }
  })

  test('approved visibility/fallback file diffs match recorded hashes and still differ from the originals', () => {
    for (const name of APPROVED_DIFF_FILES) {
      assert.equal(hashFile(name), APPROVED_DIFF_SHA256[name], `${name} changed beyond the approved minimal diff`)
      assert.notEqual(APPROVED_DIFF_SHA256[name], ORIGINAL_SHA256[name], `${name} should record an approved diff`)
    }
    assert.equal(APPROVED_DIFF_FILES.length, 4, 'only the four approved source files may differ from the first version')
  })

  test('environment.ts differs from the original only by its local Daylight type import', () => {
    const oldImport = "import type { Daylight } from '../../../app/daylight'"
    const newImport = "import type { Daylight } from './daylight.ts'"
    for (const name of ['environment.ts']) {
      const source = read(name)
      assert.equal(source.split(newImport).length - 1, 1, `${name} must have exactly one local Daylight import`)
      assert.equal(source.includes(oldImport), false, `${name} must not keep the old app/daylight import`)
      const reverted = source.split(newImport).join(oldImport)
      assert.equal(sha256(reverted), ORIGINAL_SHA256[name], `${name} changed beyond the single import line`)
    }
  })

  test('stage.ts keeps the local daylight adapter and replaces baked-resident background imports', () => {
    const source = read('stage.ts')
    assert.equal(source.includes("import type { Daylight } from './daylight.ts'"), true)
    assert.equal(source.includes("import type { Daylight } from '../../../app/daylight'"), false)
    for (const baked of ['wide.webp', 'wide-night.webp', 'tall.webp', 'tall-night.webp']) {
      assert.equal(source.includes(`from './${baked}'`), false, `stage.ts must not import baked-resident ${baked}`)
    }
    for (const empty of ['wide-empty.webp', 'wide-empty-night.webp', 'tall-empty.webp', 'tall-empty-night.webp']) {
      assert.equal(source.includes(`from './${empty}'`), true, `stage.ts must use derived character-free ${empty}`)
    }
  })
})

describe('ported core keeps the first-version visuals and stage lifecycle', () => {
  test('characters.ts still defines the seven ordered poses, court pacing and voxel character builder', () => {
    const source = read('characters.ts')
    assert.match(source, /export const poses = \[/)
    assert.match(source, /export function courtOffset\(time: number\)/)
    assert.match(source, /export class Characters/)
    assert.match(source, /draw\(time: number, selected: number, visible: ReadonlySet<number> \| readonly number\[\] = \[\]\): void/)
    assert.match(source, /if \(!isVisible\(index\)\) continue/)
    assert.ok(source.includes('never draws a resident'))
    const motions = [...source.matchAll(/motion: '(\w+)'/g)].map(match => match[1])
    assert.deepEqual(motions, ['talk', 'work', 'write', 'work', 'talk', 'read', 'play'])
    // stable physical seat definitions stay aligned with the 3D pose order
    assert.deepEqual(seating.ISLAND_SEATS.map(seat => seat.motion), motions)
    assert.equal(seating.ISLAND_SEAT_COUNT, 7)
  })

  test('core scene/model files keep their key factories and identifiers', () => {
    const expectations = {
      'blueprint.ts': ['export function deskStation', 'export const FLOOR_HEIGHT', 'export const LAND'],
      'model.ts': ['export function createIsland', 'buildTerrain', 'buildClubhouse'],
      'environment.ts': ['export class Environment', 'setDaylight({ night, gold }: Daylight)', 'MovingVoxels'],
      'scenery.ts': ['export function buildBeach', 'export function buildCourt', 'export function buildPool', 'export function buildGardenAndCove'],
      'terrain.ts': ['export function buildTerrain'],
      'buildings.ts': ['export function buildClubhouse', 'export function buildGreenhouse', 'export function buildStudio'],
      'palette.ts': ['export const PALETTE', 'export function createVoxelMaterial'],
      'voxels.ts': ['export class Voxels', 'export class MovingVoxels'],
      'appearance.ts': ['export function appearance'],
    }
    for (const [name, needles] of Object.entries(expectations)) {
      const source = read(name)
      for (const needle of needles) assert.ok(source.includes(needle), `${name} missing ${needle}`)
    }
  })

  test('stage.ts keeps mountStage, WebGL renderer, OrbitControls, camera reset/zoom, selection, handoff and dispose', () => {
    const source = read('stage.ts')
    const needles = [
      'export function mountStage(root: HTMLDivElement, image: HTMLDivElement, packet: HTMLSpanElement, options: MountStageOptions = {})',
      "from 'three'",
      "from 'three/addons/controls/OrbitControls.js'",
      'new WebGLRenderer({ canvas, context, alpha: true, antialias: true })',
      'new OrbitControls(camera, canvas)',
      'function reset()',
      'function zoom(direction: number)',
      'function fallback()',
      'webglcontextlost',
      'select(index: number) { selected = Number.isInteger(index) && visibleSeats.has(index) ? index : -1; invalidate() }',
      'send(from: number, to: number)',
      'setVisibleSeats(next: readonly number[] | ReadonlySet<number>)',
      'isStatic() { return staticNotified }',
      'cancelTransfer()',
      'characters.draw(time, selected, visibleSeats)',
      'if (!scene) return',
      'button.home-island__tag[data-seat-index]',
      'if (!visibleSeats.has(from) || !visibleSeats.has(to)) return',
      'setDaylight(light: Daylight)',
      'cancelAnimationFrame(frame)',
      'forceContextLoss()',
      'ResizeObserver',
      'IntersectionObserver',
      "matchMedia('(prefers-reduced-motion: reduce)')",
      'requestAnimationFrame(tick)',
      'dispose()',
      'renderer.shadowMap.enabled = true',
      'import wide from \'./wide-empty.webp\'',
      'import tall from \'./tall-empty.webp\'',
      'import wideNight from \'./wide-empty-night.webp\'',
      'import tallNight from \'./tall-empty-night.webp\'',
    ]
    for (const needle of needles) assert.ok(source.includes(needle), `stage.ts missing ${needle}`)
    assert.equal(source.includes("from './wide.webp'"), false)
    assert.equal(source.includes("from './tall.webp'"), false)
    assert.equal(source.includes("from './wide-night.webp'"), false)
    assert.equal(source.includes("from './tall-night.webp'"), false)
    assert.equal(/Array\.from\(root\.querySelectorAll\('button'\)\)/.test(source), false, 'labels must be bound by seat index, not 7-button array order')
  })

  test('island.css keeps original scope and only appends approved static/fallback rules', () => {
    const css = read('island.css')
    assert.equal(sha256(css), APPROVED_DIFF_SHA256['island.css'])
    assert.ok(css.startsWith('.home-island {'))
    assert.equal(/^\s*(:root|html|body)\b/m.test(css), false)
    assert.equal(/@import\b/.test(css), false)
    assert.equal(/https?:\/\//.test(css), false)
    assert.ok(css.includes('.home-island__staticNote'))
    assert.ok(css.includes('.no996-s3-island__emptyScene'))
    assert.ok(css.includes('.no996-s3-island__fallbackEmpty'))
  })
})

describe('self-contained module boundaries', () => {
  const sourceFiles = readdirSync(islandDir).filter(name => /\.(ts|tsx)$/.test(name))

  test('no old app imports or ThemeProvider hooks remain', () => {
    for (const name of sourceFiles) {
      const source = read(name)
      assert.equal(source.includes('../../../app/'), false, `${name} still imports from the old app tree`)
      assert.equal(source.includes('src/features/home'), false, `${name} still references the retired home feature path`)
      assert.equal(/useDaylight/.test(source), false, `${name} still uses the old useDaylight hook`)
      assert.equal(/ThemeProvider/.test(source), false, `${name} still depends on the old ThemeProvider`)
      assert.equal(/from ['"]@\//.test(source), false, `${name} uses the old @/ alias`)
    }
  })

  test('island source imports only local files, react or three', () => {
    for (const name of sourceFiles) {
      const source = read(name)
      const specs = [...source.matchAll(/(?:\bfrom|^\s*import)\s+['"]([^'"]+)['"]/gm)].map(match => match[1])
      for (const spec of specs) {
        const allowed = spec.startsWith('./') || spec === 'react' || spec === 'three' || spec.startsWith('three/addons/') || spec.startsWith('react/')
        assert.ok(allowed, `${name} imports unexpected module ${spec}`)
      }
    }
  })

  test('Island.tsx adapts props, daylight and cleanup without breaking mountStage', () => {
    const source = read('Island.tsx')
    const needles = [
      "import { mountStage } from './stage'",
      "import './island.css'",
      "import { lightingForMode } from './daylight'",
      'export interface IslandProps',
      'members?: IslandMember[]',
      'selectedId?: string',
      'onSelectMember?: (id: string) => void',
      'onSelect?: (id: string) => void',
      'transfer?: IslandTransfer',
      'onTransfer?: (transfer: IslandTransfer) => void',
      'controls?: MutableRefObject<IslandControls | null>',
      "daylight?: 'light' | 'dark' | 'auto'",
      'isNight?: boolean',
      'className?: string',
      'sequential?: boolean',
      'const world = mountStage(root.current!, fallback.current!, packet.current!, {',
      'world.dispose()',
      'stage.current = null',
      'controls.current = { zoom: world.zoom, reset: world.reset }',
      'stage.current?.setDaylight(lighting)',
      'stage.current?.setVisibleSeats(visibleIndexes)',
      'stage.current?.select(selected)',
      'stage.current?.send(from, to)',
      'stage.current?.cancelTransfer()',
      'stage.current?.isStatic()',
      'lightingForMode(daylight, isNight)',
      'mapMembersToSeats(members, { sequential })',
      'data-seat-index={seat.index}',
      'data-member-id={member.id}',
      'data-status={member.status ?? \'\'}',
      'if (member === null) return null',
      'data-island-static="true"',
      'aria-pressed={seat.index === selected}',
      'export default Island',
    ]
    for (const needle of needles) assert.ok(source.includes(needle), `Island.tsx missing ${needle}`)
    assert.equal(source.includes('data-empty-seat'), false, 'empty seats must not keep DOM placeholders')
    assert.equal(source.includes('preset-preview'), false, 'preview positions are never rendered as people')
    // still preserves the original sky/sun/moon backdrop and fallback images
    assert.ok(source.includes('id="isle-stars"'))
    assert.ok(source.includes('home-island__sun'))
    assert.ok(source.includes('home-island__moon'))
    assert.ok(source.includes('className="home-island__letter"'))
  })

  test('Stage3Island fails closed by default and never renders preview/preset fake people', () => {
    const source = readFileSync(join(root, 'plugins/workbench-brand/src/client/stage3/Stage3Island.tsx'), 'utf8')
    const needles = [
      "import { visibleSeats } from './island/runtime.ts'",
      'workSnapshot?: IslandWorkSnapshot | null',
      'bindings?: readonly IslandBindingInput[] | null',
      'tasks?: readonly IslandTaskInput[] | null',
      'activity?: IslandActivityInput | null',
      'onRetryWork?: () => void',
      'data-stage3-island-state={visibility.state}',
      'data-stage3-island-visible={visibility.seatIndexes.join(\',\')}',
      'data-stage3-island-visible-count={visibility.seats.length}',
      'data-stage3-island-empty=""',
      'data-stage3-island-retry=""',
      '不加载带人物的静态图',
      '静态状态不播放交接动画',
    ]
    for (const needle of needles) assert.ok(source.includes(needle), `Stage3Island.tsx missing ${needle}`)
    assert.equal(source.includes('preset-preview'), false, 'preview positions must not be rendered as people')
    assert.equal(source.includes("status: 'preset-preview'"), false)
    assert.equal(/role\.workstation.*slice\(0,\s*n\)/.test(source), false)
  })
})

describe('seven-seat mapping helper', () => {
  test('exports stable physical seat ids/labels in pose order', () => {
    assert.deepEqual(seating.ISLAND_POSE_IDS, ['terrace', 'planning-hub', 'specialist-1', 'specialist-2', 'specialist-3', 'specialist-4', 'court'])
    assert.deepEqual(seating.ISLAND_POSE_LABELS, ['露台', '策划中枢', '专家位一', '专家位二', '专家位三', '专家位四', '球场'])
    assert.deepEqual(seating.ISLAND_SEATS.map(seat => seat.index), [0, 1, 2, 3, 4, 5, 6])
  })

  test('no members leaves seven empty seats and never invents fake members', () => {
    for (const input of [undefined, null, []]) {
      const result = seating.mapMembersToSeats(input)
      assert.equal(result.seats.length, 7)
      assert.deepEqual(result.seats.map(seat => seat.member), [null, null, null, null, null, null, null])
      assert.deepEqual(result.placed, [])
      assert.deepEqual(result.overflowIds, [])
      assert.deepEqual(result.seatIndexById, {})
    }
  })

  test('explicit posesIndex/stationIndex place members and leave gaps empty', () => {
    const members = [
      { id: 'sales', stationIndex: 5, status: 'idle', extra: 'kept' },
      { id: 'lead', posesIndex: 0, status: 'running' },
      { id: 'designer', stationIndex: 3 },
    ]
    const result = seating.mapMembersToSeats(members)
    assert.deepEqual(result.seats.map(seat => seat.member?.id ?? null), ['lead', null, null, 'designer', null, 'sales', null])
    assert.deepEqual(result.placed.map(entry => [entry.index, entry.id, entry.member.id]), [
      [0, 'terrace', 'lead'],
      [3, 'specialist-2', 'designer'],
      [5, 'specialist-4', 'sales'],
    ])
    assert.equal(result.seats[5].member.extra, 'kept')
    assert.equal(result.seats[5].member.status, 'idle')
    assert.deepEqual(result.overflowIds, [])
    assert.deepEqual(result.seatIndexById, { lead: 0, designer: 3, sales: 5 })
  })

  test('member order does not move explicitly bound seats', () => {
    const bound = [
      { id: 'a', posesIndex: 0 },
      { id: 'b', posesIndex: 1 },
      { id: 'c', posesIndex: 2 },
      { id: 'd', posesIndex: 3 },
      { id: 'e', posesIndex: 4 },
      { id: 'f', posesIndex: 5 },
      { id: 'g', posesIndex: 6 },
    ]
    const base = seating.mapMembersToSeats(bound)
    const reordered = seating.mapMembersToSeats([...bound].reverse())
    assert.deepEqual(reordered.seatIndexById, base.seatIndexById)
    assert.deepEqual(reordered.seats.map(seat => seat.member.id), base.seats.map(seat => seat.member.id))
  })

  test('conflicting, invalid and duplicate bindings go to overflow instead of guessing', () => {
    const result = seating.mapMembersToSeats([
      { id: 'conflict', posesIndex: 1, stationIndex: 2 },
      { id: 'negative', stationIndex: -1 },
      { id: 'tooHigh', posesIndex: 7 },
      { id: 'fraction', posesIndex: 1.5 },
      { id: 'text', stationIndex: '3' },
      { id: 'first', posesIndex: 4 },
      { id: 'second', posesIndex: 4 },
      { id: 'first', posesIndex: 6 },
    ])
    assert.deepEqual(result.seats.map(seat => seat.member?.id ?? null), [null, null, null, null, 'first', null, null])
    assert.deepEqual(result.overflowIds, ['conflict', 'negative', 'tooHigh', 'fraction', 'text', 'second', 'first'])
    assert.deepEqual(result.overflow.map(entry => [entry.member.id, entry.reason]), [
      ['conflict', 'conflicting-index'],
      ['negative', 'invalid-index'],
      ['tooHigh', 'invalid-index'],
      ['fraction', 'invalid-index'],
      ['text', 'invalid-index'],
      ['second', 'seat-taken'],
      ['first', 'duplicate-id'],
    ])
    assert.deepEqual(result.seatIndexById, { first: 4 })
  })

  test('unindexed members are unbound by default, or fill lowest free seats only when sequential is on', () => {
    const members = [
      { id: 'explicit', stationIndex: 4 },
      { id: 'u1' },
      { id: 'u2' },
    ]
    const strict = seating.mapMembersToSeats(members)
    assert.deepEqual(strict.seats.map(seat => seat.member?.id ?? null), [null, null, null, null, 'explicit', null, null])
    assert.deepEqual(strict.overflowIds, ['u1', 'u2'])
    assert.deepEqual(strict.overflow.map(entry => entry.reason), ['unbound', 'unbound'])

    const ordered = seating.mapMembersToSeats(members, { sequential: true })
    assert.deepEqual(ordered.seats.map(seat => seat.member?.id ?? null), ['u1', 'u2', null, null, 'explicit', null, null])
    assert.deepEqual(ordered.overflowIds, [])
  })

  test('more than seven members are all reported in overflowIds, never truncated', () => {
    const bound = Array.from({ length: 9 }, (_, index) => ({ id: `m${index}`, stationIndex: index }))
    const result = seating.mapMembersToSeats(bound)
    assert.equal(result.placed.length, 7)
    assert.deepEqual(result.seats.map(seat => seat.member.id), ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6'])
    assert.deepEqual(result.overflowIds, ['m7', 'm8'])
    assert.deepEqual(result.overflow.map(entry => entry.reason), ['invalid-index', 'invalid-index'])

    const unbound = Array.from({ length: 10 }, (_, index) => ({ id: `u${index}` }))
    const ordered = seating.mapMembersToSeats(unbound, { sequential: true })
    assert.deepEqual(ordered.seats.map(seat => seat.member.id), ['u0', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6'])
    assert.deepEqual(ordered.overflowIds, ['u7', 'u8', 'u9'])
    assert.deepEqual(ordered.overflow.map(entry => entry.reason), ['overflow', 'overflow', 'overflow'])
  })

  test('selection resolves by selectedId first and falls back to member.selected', () => {
    const members = [
      { id: 'a', posesIndex: 0 },
      { id: 'b', posesIndex: 3 },
      { id: 'c', posesIndex: 6, selected: true },
      { id: 'unseated', posesIndex: 9 },
    ]
    const result = seating.mapMembersToSeats(members)
    assert.equal(seating.resolveSelectedSeat(result, 'b'), 3)
    assert.equal(seating.resolveSelectedSeat(result, 'a'), 0)
    assert.equal(seating.resolveSelectedSeat(result, 'unseated'), -1)
    assert.equal(seating.resolveSelectedSeat(result, 'unknown'), -1)
    assert.equal(seating.resolveSelectedSeat(result), 6)
    assert.equal(seating.resolveSelectedSeat(result, null), 6)
    const noneSelected = seating.mapMembersToSeats([{ id: 'a', posesIndex: 2 }])
    assert.equal(seating.resolveSelectedSeat(noneSelected), -1)
  })
})

describe('local daylight adapter', () => {
  test('defaults to plain daylight without consulting the host clock', () => {
    const day = daylightMod.lightingForMode(undefined, undefined, new Date(2026, 11, 19, 1, 0, 0))
    assert.equal(day.night, 0)
    assert.equal(day.day, 1)
    assert.equal(day.gold, 0)
    assert.equal(day.dark, false)
    assert.deepEqual(Object.keys(day).sort(), ['dark', 'day', 'gold', 'moonArc', 'morning', 'night', 'sunArc'])
  })

  test('light/dark modes and isNight override resolve deterministically', () => {
    const dark = daylightMod.lightingForMode('dark', undefined)
    assert.equal(dark.night, 1)
    assert.equal(dark.day, 0)
    assert.equal(dark.gold, 0)
    assert.equal(dark.dark, true)
    const light = daylightMod.lightingForMode('light', undefined)
    assert.equal(light.night, 0)
    assert.equal(light.day, 1)
    assert.equal(daylightMod.lightingForMode('light', true).night, 1)
    assert.equal(daylightMod.lightingForMode('dark', false).day, 1)
  })

  test('auto follows the supplied local clock', () => {
    assert.equal(daylightMod.lightingForMode('auto', undefined, new Date(2026, 11, 19, 12, 0, 0)).day, 1)
    assert.equal(daylightMod.lightingForMode('auto', undefined, new Date(2026, 11, 19, 0, 0, 0)).night, 1)
    const midday = daylightMod.daylight(new Date(2026, 11, 19, 12, 0, 0), 'auto')
    assert.equal(midday.dark, false)
  })
})
