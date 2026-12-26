import assert from 'node:assert/strict'
import { test } from 'node:test'
import { scanCssControlSkin, LAYOUT_PROPS } from '../../../scripts/architecture/lib/control-skin.mjs'

const rules = (css, domain = new Set()) => scanCssControlSkin(css, 'fixture.css', domain).map((s) => s.rule)

test('control-skin: direct .wb-* selector with appearance props is a violation', () => {
  const css = '.panel .wb-btn { background: red; border-radius: 0; }'
  assert.deepEqual(rules(css), ['control-skin'])
})

test('control-skin: direct .wb-* selector with only layout props passes', () => {
  const css = '.panel .wb-btn { margin-left: auto; flex: none; }'
  assert.deepEqual(rules(css), [])
})

test('control-skin: inner shared classes (.wb-btn__label / .wb-checkbox__input) are detected', () => {
  const css = '.x .wb-btn__label { padding: 0 8px; }\n.y .wb-checkbox__input { width: 20px; }'
  // padding is not layout; width is layout, so only the first rule is a site.
  assert.deepEqual(rules(css), ['control-skin'])
})

test('control-skin: domain class cross-reference only fires for collected classes', () => {
  const css = '.picker { height: auto; padding: 10px; }\n.other { height: auto; }'
  assert.deepEqual(rules(css, new Set(['picker'])), ['domain-class-skin'])
  assert.deepEqual(rules(css, new Set()), [])
})

test('control-skin: element-level control resets are violations', () => {
  const css = '.scope button { cursor: pointer; }\n.scope input:focus { outline: none; }'
  assert.deepEqual(rules(css), ['element-control-reset', 'element-control-reset'])
})

test('control-skin: layout-only element rules pass', () => {
  const css = '.scope > button { flex: 1 1 auto; min-width: 0; }'
  assert.deepEqual(rules(css), [])
})

test('control-skin: grouping at-rules are recursed, keyframes are ignored', () => {
  const css = [
    '@media (max-width: 960px) { .a .wb-select { font-size: 12px; } }',
    '@keyframes pulse { from { opacity: 0; } to { opacity: 1; } }',
    '@supports (display: grid) { .b { display: grid; gap: 4px; } }',
  ].join('\n')
  assert.deepEqual(rules(css), ['control-skin'])
})

test('control-skin: comments and strings do not fabricate selectors', () => {
  const css = '/* .wb-btn { color: red; } */\n.note::after { content: ".wb-btn { color: red; }"; }'
  assert.deepEqual(rules(css), [])
})

test('control-skin: layout whitelist covers the sanctioned layout vocabulary', () => {
  for (const prop of ['display', 'gap', 'width', 'margin-left', 'grid-template-columns']) {
    assert.equal(LAYOUT_PROPS.has(prop), true, prop)
  }
  for (const prop of ['background', 'border', 'border-radius', 'color', 'font-size', 'padding', 'height']) {
    assert.equal(LAYOUT_PROPS.has(prop), false, prop)
  }
})

test('control-skin: multi-selector rules report each offending selector once', () => {
  const css = '.a .wb-btn, .b .wb-input { color: red; }'
  const sites = scanCssControlSkin(css, 'fixture.css', new Set())
  assert.equal(sites.length, 2)
  assert.equal(sites[0].line, 1)
})
