/**
 * script-lab 公共控件迁移守卫（纯 Node SSR；无浏览器、模型或真实 Host）。
 *
 * 锁住：无原生 button/input/textarea/select/option；标准控件来自 public
 * shared/workbench-ui/client/ui.tsx；旧视觉类名与 data/aria 钩子仍在 SSR 输出中，
 * 提词器的全屏/键盘/计时/滚动锁源码语义继续存在。
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'

async function loadModules() {
  const exports = [
    `export * as studio from './${RESTORED_DIR}/script-lab.tsx'`,
    `export * as pageHeader from './${RESTORED_DIR}/script-lab/views/page-header.tsx'`,
    `export * as teleprompter from './${RESTORED_DIR}/script-lab/teleprompter.tsx'`,
  ].join('\n')
  const result = await build({
    stdin: {
      contents: exports,
      resolveDir: repoRoot,
      loader: 'ts',
      sourcefile: 'script-lab-shared-controls-barrel.ts',
    },
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [visualUiStub()],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const loaded = await loadModules()
const { studio, pageHeader, teleprompter } = loaded
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props))
const noop = () => {}

function listTsx(dir) {
  const out = []
  for (const entry of readdirSync(resolve(repoRoot, dir), { withFileTypes: true })) {
    if (entry.isDirectory()) out.push(...listTsx(`${dir}/${entry.name}`))
    else if (entry.name.endsWith('.tsx')) out.push(`${dir}/${entry.name}`)
  }
  return out
}

const scriptFiles = [
  `${RESTORED_DIR}/script-lab.tsx`,
  ...listTsx(`${RESTORED_DIR}/script-lab`).sort(),
]

test('script-lab source has no native standard controls and imports shared workbench-ui', () => {
  assert.ok(scriptFiles.includes(`${RESTORED_DIR}/script-lab.tsx`))
  assert.ok(scriptFiles.length >= 17)
  for (const required of [
    'script-lab/teleprompter.tsx',
    'script-lab/views/input-form.tsx',
    'script-lab/views/advanced-fields.tsx',
    'script-lab/views/page-header.tsx',
    'script-lab/workspaces/video-workspace.tsx',
  ]) {
    assert.ok(scriptFiles.includes(`${RESTORED_DIR}/${required}`), `missing ${required}`)
  }
  for (const file of scriptFiles) {
    const source = readFileSync(resolve(repoRoot, file), 'utf8')
    assert.equal(/<(button|input|textarea|select|option)\b/.test(source), false, `${file} must not render native controls`)
    assert.equal(/\b(RestoredSelect|RestoredTopbarButton|RestoredTopbarBind|RestoredTopbarStatus)\b/.test(source), false, `${file} must not use legacy Restored* controls`)
    if (/\b(Button|Pressable|Input|TextArea|Select|Checkbox)\b/.test(source)) {
      assert.match(source, /from '(?:\.\.\/)+shared\/workbench-ui\/client\/ui\.tsx'/, `${file} must import shared workbench-ui`)
    }
  }
})

test('script-lab pages SSR shared controls while keeping legacy class hooks and data attributes', () => {
  const segments = [
    { id: 'v1', name: '第一镜', purpose: '开场', spoken: '第一句口播', visual: '画面一' },
    { id: 'v2', name: '第二镜', purpose: '', spoken: '第二句口播', visual: '' },
  ]
  const videoHtml = render(studio.RestoredVideoScriptStudio, {
    context: { spaceId: 'shared-controls' },
    initialSegments: segments,
  })
  assert.match(videoHtml, /class="wb-btn wb-btn--ghost slr-btn slr-btn--primary"/)
  assert.match(videoHtml, /data-studio-primary="" data-script-primary=""/)
  assert.match(videoHtml, /data-script-handoff=""/)
  assert.match(videoHtml, /class="wb-btn wb-btn--ghost slr-btn slr-btn--sm slr-phone__play-btn"/)
  assert.match(videoHtml, /class="slr-box__tag"/)
  assert.match(videoHtml, /class="wb-field[^"]*slr-control"/)
  assert.match(videoHtml, /class="wb-textarea"/)
  assert.match(videoHtml, /class="wb-input"/)
  assert.match(videoHtml, /class="wb-input__el slr-box__input"/)
  assert.equal(/<select[\s>]|<option[\s>]/.test(videoHtml), false)
  assert.equal(/class="no996-restored-select/.test(videoHtml), false)

  const liveSegments = [
    { id: 'l1', name: '章节一', purpose: '', spoken: '口播一', action: '' },
    { id: 'l2', name: '章节二', purpose: '', spoken: '口播二', action: '' },
  ]
  const liveHtml = render(studio.RestoredLiveScriptStudio, {
    context: { spaceId: 'shared-controls' },
    initialSegments: liveSegments,
    initialProducts: [{ id: 'p1', name: '商品甲', note: '备注甲' }],
  })
  assert.match(liveHtml, /class="wb-pressable slr-tl__block"/)
  assert.match(liveHtml, /class="wb-field wb-checkbox-field"/)
  assert.match(liveHtml, /class="wb-checkbox"/)
  assert.match(liveHtml, /class="wb-checkbox__input"/)
  assert.match(liveHtml, /class="wb-btn wb-btn--ghost slr-btn slr-btn--sm slr-btn--danger"/)
  assert.match(liveHtml, /class="wb-input__el slr-input"/)
})

test('script page header and teleprompter SSR shared Select/Button/Input with original ARIA', () => {
  const header = render(pageHeader.ScriptPageHeader, {
    titleId: 'title',
    mode: 'video',
    view: 'work',
    onViewChange: noop,
    personaOn: true,
    onTogglePersona: noop,
  })
  assert.match(header, /class="slr-tabs no996-topbarSeg" role="tablist" aria-label="页面视图"/)
  assert.match(header, /class="wb-btn wb-btn--ghost slr-tab" role="tab" aria-selected="true"/)
  assert.match(header, /role="combobox"/)
  assert.match(header, /aria-label="页面视图"/)
  assert.match(header, /class="wb-btn wb-btn--ghost slr-persona is-on"[^>]*aria-pressed="true"[^>]*data-on=""/)
  assert.equal(header.includes('no996-restored-select'), false)

  const items = [
    { id: 'v1', name: '第一镜', spoken: '第一句口播', aside: '', purpose: '' },
    { id: 'v2', name: '第二镜', spoken: '', aside: '', purpose: '' },
  ]
  const prompter = render(teleprompter.TeleprompterOverlay, {
    mode: 'video',
    product: '春茶礼盒',
    items,
    onClose: noop,
  })
  assert.match(prompter, /role="dialog" aria-modal="true" aria-label="全屏提词器"/)
  assert.match(prompter, /class="wb-field[^"]*slr-control"/)
  assert.equal((prompter.match(/class="wb-input__el"/g) || []).length, 2)
  assert.match(prompter, /type="range"[^>]*aria-label="滚屏速度"/)
  assert.match(prompter, /type="range"[^>]*aria-label="提词字号"/)
  assert.match(prompter, /class="wb-btn wb-btn--ghost slr-prompter__btn-play"/)
  assert.match(prompter, /class="wb-btn wb-btn--ghost slr-prompter__btn-ghost"/)
  assert.match(prompter, /class="wb-btn wb-btn--ghost slr-prompter__btn-close"/)
  assert.match(prompter, /aria-label="关闭提词器"/)
  assert.match(prompter, /空格键/)
  assert.match(prompter, /Esc/)
})

test('teleprompter keeps fullscreen keyboard timer scroll-lock and cleanup semantics', () => {
  const source = readFileSync(resolve(repoRoot, `${RESTORED_DIR}/script-lab/teleprompter.tsx`), 'utf8')
  for (const token of [
    "document.body.style.overflow = 'hidden'",
    'document.body.style.overflow = previous',
    "document.addEventListener('keydown', onKey)",
    "document.removeEventListener('keydown', onKey)",
    "event.key === 'Escape'",
    "event.key === ' '",
    "event.key === 'Home'",
    'window.setInterval',
    'window.clearInterval(timer)',
    'prefers-reduced-motion: reduce',
    'restoreFocusRef.current',
    'window.scrollTo(restoreScrollRef.current.x, restoreScrollRef.current.y)',
  ]) {
    assert.ok(source.includes(token), `teleprompter must keep ${token}`)
  }
})
