/**
 * Pure ordering tests for attaching a local crop to the native composer.
 * No DSH host, browser, model or network is involved.
 */
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))

async function loadTs(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'],
    loader: { '.css': 'text' },
    plugins: [visualUiStub()],
    define: { 'process.env.NODE_ENV': '"production"' },
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const attach = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual-chat/crop-attach.ts')

function blobFixture() {
  return new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' })
}

test('attach opens the exact tracked session before calling attachDraftFile', async () => {
  const calls = []
  const outcome = await attach.attachVisualCropToSession({
    sessionId: 'session-1',
    expectedImageId: 'image-1',
    blob: blobFixture(),
    fileName: 'crop.png',
    getCurrentImageId: () => 'image-1',
    openSession: () => { calls.push('open'); return true },
    attachDraftFile: (input) => {
      calls.push(['attach', input.expectedSessionId, input.fileName, input.blob.type])
      return { ok: true, mode: 'inline' }
    },
  })
  assert.deepEqual(calls, ['open', ['attach', 'session-1', 'crop.png', 'image/png']])
  assert.deepEqual(outcome, { opened: true, result: { ok: true, mode: 'inline' } })
})

test('attach never runs without a bound session or when opening the session fails', async () => {
  const calls = []
  const missing = await attach.attachVisualCropToSession({
    sessionId: null,
    expectedImageId: 'image-1',
    blob: blobFixture(),
    fileName: 'crop.png',
    getCurrentImageId: () => 'image-1',
    openSession: () => { calls.push('open'); return true },
    attachDraftFile: () => { calls.push('attach'); return { ok: true, mode: 'inline' } },
  })
  assert.equal(missing.opened, false)
  assert.equal(missing.result.ok, false)
  assert.match(missing.result.message, /尚未绑定/)
  assert.deepEqual(calls, [])

  const openFailed = await attach.attachVisualCropToSession({
    sessionId: 'session-1',
    expectedImageId: 'image-1',
    blob: blobFixture(),
    fileName: 'crop.png',
    getCurrentImageId: () => 'image-1',
    openSession: () => { calls.push('open'); return false },
    attachDraftFile: () => { calls.push('attach'); return { ok: true, mode: 'inline' } },
  })
  assert.equal(openFailed.opened, false)
  assert.equal(openFailed.result.ok, false)
  assert.match(openFailed.result.message, /仍可复制或下载/)
  assert.deepEqual(calls, ['open'])
})

test('attach re-checks the selected work before and after opening', async () => {
  const calls = []
  let current = 'image-2'
  const before = await attach.attachVisualCropToSession({
    sessionId: 'session-1',
    expectedImageId: 'image-1',
    blob: blobFixture(),
    fileName: 'crop.png',
    getCurrentImageId: () => current,
    openSession: () => { calls.push('open'); return true },
    attachDraftFile: () => { calls.push('attach'); return { ok: true, mode: 'inline' } },
  })
  assert.equal(before.opened, false)
  assert.equal(before.result.ok, false)
  assert.match(before.result.message, /当前作品已切换/)
  assert.deepEqual(calls, [])

  current = 'image-1'
  const after = await attach.attachVisualCropToSession({
    sessionId: 'session-1',
    expectedImageId: 'image-1',
    blob: blobFixture(),
    fileName: 'crop.png',
    getCurrentImageId: () => current,
    openSession: () => { calls.push('open'); current = 'image-3'; return true },
    attachDraftFile: () => { calls.push('attach'); return { ok: true, mode: 'inline' } },
  })
  assert.equal(after.opened, true)
  assert.equal(after.result.ok, false)
  assert.match(after.result.message, /当前作品已切换/)
  assert.deepEqual(calls, ['open'])
})

test('attach failure stays honest and never pretends the crop was attached', async () => {
  const failed = await attach.attachVisualCropToSession({
    sessionId: 'session-1',
    expectedImageId: 'image-1',
    blob: blobFixture(),
    fileName: 'crop.png',
    getCurrentImageId: () => 'image-1',
    openSession: () => true,
    attachDraftFile: () => ({ ok: false, message: '宿主没有原生图片附件入口' }),
  })
  assert.equal(failed.opened, true)
  assert.deepEqual(failed.result, { ok: false, message: '宿主没有原生图片附件入口' })

  const thrown = await attach.attachVisualCropToSession({
    sessionId: 'session-1',
    expectedImageId: 'image-1',
    blob: blobFixture(),
    fileName: 'crop.png',
    getCurrentImageId: () => 'image-1',
    openSession: () => true,
    attachDraftFile: () => { throw new Error('boom') },
  })
  assert.equal(thrown.opened, true)
  assert.equal(thrown.result.ok, false)
  assert.match(thrown.result.message, /仍可复制或下载/)
})
