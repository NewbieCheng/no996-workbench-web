/**
 * E1 legacy studio consolidation contract.
 *
 * Proves that:
 * - the old studios/pages/* TSX renderers are gone and have no production imports;
 * - the shared *-model/*-store modules stay available and functional;
 * - StudioHost routes the 16 visible pages plus the legacy `position` alias only
 *   through the restored implementations, with no duplicate legacy re-exports;
 * - studios/index.ts keeps the exports still used by the repo/current tests and
 *   drops unreferenced legacy UI helpers.
 *
 * Offline only: esbuild in-memory SSR bundle, synthetic context, no network.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

const STUDIOS_DIR = 'plugins/workbench-brand/src/client/studios'
const PAGES_DIR = `${STUDIOS_DIR}/pages`
const RESTORED_DIR = `${STUDIOS_DIR}/restored`

const REMOVED_LEGACY_FILES = [
  'pages/content.tsx',
  'pages/content-video.tsx',
  'pages/content-social.tsx',
  'pages/content-session.ts',
  'pages/content-shared.tsx',
  'pages/content-styles.ts',
  'pages/foundation.tsx',
  'pages/media.tsx',
  'pages/media-style.ts',
  'pages/visual.tsx',
  'pages/visual-style.ts',
  'StudioFrame.tsx',
  'StudioPage.tsx',
  'StudioWorkspace.tsx',
  'TitlesStudio.tsx',
  'MomentsStudio.tsx',
  'StudioPlaceholder.tsx',
]
const SHARED_MODULES = [
  'content-model.ts',
  'foundation-model.ts',
  'foundation-store.ts',
  'media-model.ts',
  'visual-model.ts',
]

/** pageId -> restored component/file and expected SSR page marker/label. */
const RESTORED_ROUTES = [
  ['persona', 'RestoredPersonaStudio', 'restored/persona.tsx', 'persona', '建立人设'],
  ['product-hub', 'RestoredProductHubStudio', 'restored/product-hub.tsx', 'product-hub', '产品中心'],
  ['product-images', 'RestoredProductImagesStudio', 'restored/visual-studios.tsx', 'product-images', '产品细节图'],
  ['posters', 'RestoredPostersStudio', 'restored/visual-studios.tsx', 'posters', '模板海报'],
  ['poster-remake', 'RestoredPosterRemakeStudio', 'restored/visual-studios.tsx', 'poster-remake', '海报复刻'],
  ['detail-page', 'RestoredDetailPageStudio', 'restored/visual-studios.tsx', 'detail-page', '电商详情页'],
  ['position', 'RestoredProductHubStudio', 'restored/product-hub.tsx', 'product-hub', '产品中心'],
  ['titles', 'RestoredTitlesStudio', 'restored/titles.tsx', 'titles', '爆款标题'],
  ['video-script', 'RestoredVideoScriptStudio', 'restored/script-lab.tsx', 'video-script', '短视频创作'],
  ['live-script', 'RestoredLiveScriptStudio', 'restored/script-lab.tsx', 'live-script', '直播脚本'],
  ['xiaohongshu', 'RestoredXiaohongshuStudio', 'restored/xiaohongshu.tsx', 'xiaohongshu', '小红书快捷创作'],
  ['wechat-article', 'RestoredWechatStudio', 'restored/wechat-article.tsx', 'wechat-article', '公众号快捷创作'],
  ['moments', 'RestoredMomentsStudio', 'restored/moments.tsx', 'moments', '朋友圈快捷创作'],
  ['copy', 'RestoredCopyStudio', 'restored/copy-studio.tsx', 'copy', '爆款文案'],
  ['voice', 'RestoredVoiceStudio', 'restored/voice.tsx', 'voice', '配音工坊'],
  ['digital-human', 'RestoredDigitalHumanStudio', 'restored/digital-human.tsx', 'digital-human', '数字人'],
  ['extension', 'RestoredExtensionStudio', 'restored/extension.tsx', 'extension', '采集与素材'],
]

const contentModel = await import('../../../plugins/workbench-brand/src/client/studios/pages/content-model.ts')
const foundationModel = await import('../../../plugins/workbench-brand/src/client/studios/pages/foundation-model.ts')
const foundationStore = await import('../../../plugins/workbench-brand/src/client/studios/pages/foundation-store.ts')
const mediaModel = await import('../../../plugins/workbench-brand/src/client/studios/pages/media-model.ts')
const visualModel = await import('../../../plugins/workbench-brand/src/client/studios/pages/visual-model.ts')
const pagesModule = await import('../../../plugins/workbench-brand/src/client/studios/pages.ts')

async function loadHostBundle() {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${STUDIOS_DIR}/index.ts`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    plugins: [visualUiStub()],
    metafile: true,
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  const inputs = Object.keys(result.metafile.inputs).map((entry) => entry.replace(/\\/g, '/'))
  return { exports: module.exports, inputs }
}

const studioUi = await loadHostBundle()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const renderHost = (props) => renderToStaticMarkup(React.createElement(studioUi.exports.StudioHost, props))

function collectSourceFiles(dir) {
  const files = []
  const walk = (relative) => {
    for (const entry of readdirSync(resolve(repoRoot, relative), { withFileTypes: true })) {
      const next = `${relative}/${entry.name}`
      if (entry.isDirectory()) walk(next)
      else if (/\.(ts|tsx|mjs|js)$/.test(entry.name)) files.push(next)
    }
  }
  walk(dir)
  return files
}

test('legacy pages/* renderers are removed while shared model/store contracts stay loadable', () => {
  for (const relative of REMOVED_LEGACY_FILES) {
    assert.equal(
      existsSync(resolve(repoRoot, `${STUDIOS_DIR}/${relative}`)),
      false,
      `${relative} must be removed`,
    )
  }
  assert.deepEqual(readdirSync(resolve(repoRoot, PAGES_DIR)).sort(), [...SHARED_MODULES].sort())

  // No production source may still import a removed legacy page module.
  const escaped = REMOVED_LEGACY_FILES.map((relative) => relative.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const dangling = new RegExp(`(?:from|import\\s*\\()\\s*['"][^'"]*(?:${escaped.join('|')})['"]`)
  for (const root of ['plugins/workbench-brand/src', 'shared', 'server']) {
    for (const file of collectSourceFiles(root)) {
      assert.equal(dangling.test(read(file)), false, `${file} still imports a removed legacy renderer`)
    }
  }

  // Shared contracts remain functional (not merely left as dead files).
  assert.equal(contentModel.createDefaultContentState('video-script').pageId, 'video-script')
  assert.equal(contentModel.CONTENT_CREATION_PRESET_ID, 'content-creation')
  for (const pageId of contentModel.CONTENT_PAGE_IDS) {
    const page = pagesModule.getStudioPage(pageId)
    assert.equal(contentModel.CONTENT_PAGE_META[pageId].label, page.label)
  }
  const personaForm = foundationModel.createPersonaForm({ id: 'p1', label: '旧人设', version: 'v1' })
  assert.equal(personaForm.name, '旧人设')
  assert.equal(foundationModel.createPersonaState().sourceId, '')
  foundationStore.clearFoundationDrafts()
  foundationStore.writeFoundationDraft('consolidation-key', { value: 1 })
  assert.deepEqual(foundationStore.readFoundationDraft('consolidation-key'), { value: 1 })
  foundationStore.clearFoundationDrafts()
  assert.equal(foundationStore.readFoundationDraft('consolidation-key'), null)
  assert.deepEqual(mediaModel.normalizeVerifiedOptions([]), [])
  assert.deepEqual(mediaModel.createInitialVoiceDraft(), {
    script: '',
    voiceId: '',
    voiceNote: '',
    rate: '1',
    split: 'paragraph',
    remark: '',
  })
  assert.equal(mediaModel.mediaScopeKey('voice', { spaceId: 'sp', projectId: 'proj' }), 'sp::proj::voice')
  assert.deepEqual(visualModel.VISUAL_PAGE_IDS, ['product-images', 'posters', 'poster-remake', 'detail-page'])
  assert.equal(visualModel.createDefaultPostersState().params.ratio, 'portrait')
  assert.deepEqual(visualModel.createDefaultDetailState().screens, [])
})

test('StudioHost source imports and renders only restored page entries', () => {
  const source = read(`${STUDIOS_DIR}/StudioHost.tsx`)
  const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1])

  assert.deepEqual(imports.filter((sourcePath) => sourcePath.startsWith('./pages/')), [], 'no legacy pages/* imports')
  for (const legacyImport of ['./TitlesStudio.tsx', './MomentsStudio.tsx', './StudioFrame.tsx']) {
    assert.equal(imports.includes(legacyImport), false, `StudioHost must not import ${legacyImport}`)
  }
  for (const restoredFile of new Set(RESTORED_ROUTES.map((route) => route[2]))) {
    assert.ok(imports.includes(`./${restoredFile}`), `StudioHost imports ${restoredFile}`)
  }
  for (const component of new Set(RESTORED_ROUTES.map((route) => route[1]))) {
    assert.match(source, new RegExp(`<${component}\\b`), `StudioHost renders ${component}`)
  }
  assert.equal(imports.includes('./StudioPlaceholder.tsx'), false, 'removed placeholder must not be imported')
  assert.equal(existsSync(resolve(repoRoot, `${STUDIOS_DIR}/StudioPlaceholder.tsx`)), false)
  assert.match(source, /export function StudioDirectory\(/)
  assert.equal(
    /export\s*\{[^}]*(?:StudioFrame|TitlesStudio|MomentsStudio|StudioPlaceholder)\b/.test(source),
    false,
    'StudioHost must not duplicate re-exports owned by index.ts/individual modules',
  )
})

test('production studio bundle contains restored entries, kept models and no removed renderers', () => {
  const inputs = studioUi.inputs
  for (const restoredFile of new Set(RESTORED_ROUTES.map((route) => route[2]))) {
    assert.ok(inputs.some((input) => input.endsWith(`/studios/${restoredFile}`)), `${restoredFile} is bundled`)
  }
  for (const relative of REMOVED_LEGACY_FILES) {
    assert.equal(
      inputs.some((input) => input.endsWith(`/studios/${relative}`)),
      false,
      `removed ${relative} must not be bundled`,
    )
  }
  for (const shared of ['pages/foundation-model.ts', 'pages/foundation-store.ts', 'pages/visual-model.ts']) {
    assert.ok(inputs.some((input) => input.endsWith(`/studios/${shared}`)), `${shared} stays bundled for restored pages`)
  }
  assert.ok(inputs.some((input) => input.endsWith('/studios/restored/shared/restored.tsx')))
  assert.equal(inputs.some((input) => input.includes('/src/features/')), false)
  for (const removed of ['StudioFrame.tsx', 'StudioPage.tsx', 'StudioWorkspace.tsx', 'TitlesStudio.tsx', 'MomentsStudio.tsx', 'StudioPlaceholder.tsx', 'studios.css']) {
    assert.equal(existsSync(resolve(repoRoot, `${STUDIOS_DIR}/${removed}`)), false, `${removed} must stay deleted`)
    assert.equal(inputs.some((input) => input.endsWith(`/studios/${removed}`)), false, `${removed} must not be bundled`)
  }
})

test('StudioHost renders every registered page (16 visible + legacy position) through its restored component', () => {
  assert.equal(pagesModule.STUDIO_PAGES.length, 17)
  assert.equal(pagesModule.STUDIO_NAV_PAGES.length, 16)
  assert.deepEqual(
    [...new Set(RESTORED_ROUTES.map((route) => route[0]))].sort(),
    pagesModule.STUDIO_PAGES.map((page) => page.pageId).sort(),
    'route table covers every registered pageId',
  )

  const legacyMarkers = [
    'data-studio-content-page',
    'data-foundation-page=',
    'data-media-voice-script',
    'data-no996-visual-pages',
  ]
  for (const [pageId, , , renderedPageId, label] of RESTORED_ROUTES) {
    const html = renderHost({ pageId, context: { spaceId: `legacy-route-${pageId}` } })
    assert.ok(html.includes('data-no996-studio-root=""'), `${pageId} keeps the studio root`)
    assert.ok(html.includes('data-no996-restored=""'), `${pageId} renders a restored implementation`)
    assert.ok(html.includes(`data-studio-page="${renderedPageId}"`), `${pageId} renders ${renderedPageId}`)
    assert.ok(html.includes(label), `${pageId} shows ${label}`)
    assert.equal(html.includes('data-studio-placeholder='), false, `${pageId} is not a placeholder`)
    assert.equal(html.includes('data-studio-missing=""'), false, `${pageId} is not a missing panel`)
    for (const marker of legacyMarkers) {
      assert.equal(html.includes(marker), false, `${pageId} must not render removed legacy markup ${marker}`)
    }
  }

  // The legacy position route is literally the same restored product-hub output.
  const context = {
    spaceId: 'legacy-position-equal',
    projectId: 'proj-a',
    products: [{ id: 'p1', label: '春茶礼盒', version: 'v1' }],
    materials: [{ id: 'm1', label: '产品资料', version: 'v1' }],
  }
  assert.equal(
    renderHost({ pageId: 'position', context }),
    renderHost({ pageId: 'product-hub', context }),
    'position alias renders the restored product-hub implementation',
  )

  const directory = renderHost({ pageId: null, context: {} })
  assert.ok(directory.includes('data-studio-directory=""'))
  assert.ok(directory.includes('data-studio-ready-count="16"'))
  assert.ok(directory.includes('data-studio-page-entry="persona"'))
  assert.ok(directory.includes('data-studio-page-entry="extension"'))
  assert.equal(directory.includes('data-studio-page-entry="position"'), false, 'merged position is not a visible directory entry')

  const missing = renderHost({ pageId: 'not-a-registered-studio', context: {} })
  assert.ok(missing.includes('data-studio-missing=""'))
  assert.equal(missing.includes('data-no996-restored=""'), false)
})

test('studios/index.ts export audit keeps repo/test consumers and removes unreferenced legacy surface', () => {
  const indexSource = read(`${STUDIOS_DIR}/index.ts`)
  const exp = studioUi.exports

  for (const name of [
    'STUDIO_PAGES',
    'STUDIO_PAGE_IDS',
    'READY_STUDIO_PAGE_IDS',
    'STUDIO_PAGE_COUNT',
    'STUDIO_GROUPS',
    'findStudioPage',
    'getStudioPage',
    'isStudioPageReady',
    'CONTENT_CREATION_PRESET',
    'STUDIO_METHODS',
    'getStudioMethodConfig',
    'StudioHost',
    'StudioDirectory',
    'StudioIcon',
    'STUDIOS_CSS',
    'useStudioStyle',
    'buildStudioHandoff',
    'buildStudioExecutionInput',
    'validateStudioForm',
    'hydrateStudioState',
    'addManualDraftItem',
    'appendExecutionItems',
    'createStudioVersion',
    'studioScopeKey',
    'readStudioDraft',
    'writeStudioDraft',
    'clearStudioDraftMemory',
    'copyTextToClipboard',
    'readStudioConnection',
    'runStudioExecution',
    'runStudioHandoff',
    'normalizeStudioOutcome',
  ]) {
    assert.ok(name in exp, `kept export missing at runtime: ${name}`)
  }

  // Removed because no repo consumer exists; StudioHost keeps StudioMissing internal.
  for (const removed of ['StudioMissing', 'pagesForGroup', 'secondaryOptionLabel']) {
    assert.equal(removed in exp, false, `unreferenced export should be removed: ${removed}`)
  }
  for (const removedType of ['StudioFrameProps', 'StudioEditorProps', 'StudioWorkspaceProps']) {
    assert.equal(indexSource.includes(removedType), false, `unreferenced type re-export should be removed: ${removedType}`)
  }

  // The old demo UI surface is gone; only the active host/directory remain.
  for (const legacyExport of ['StudioFrame', 'StudioPage', 'StudioWorkspace', 'StudioPlaceholder', 'TitlesStudio', 'MomentsStudio']) {
    assert.equal(legacyExport in exp, false, `legacy export must stay removed: ${legacyExport}`)
    assert.equal(new RegExp(`\\b${legacyExport}\\b`).test(indexSource), false, `index.ts must not mention legacy export ${legacyExport}`)
  }
  assert.equal(typeof exp.StudioDirectory, 'function', 'active StudioDirectory remains exported')
})
