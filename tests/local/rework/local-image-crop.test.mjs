/**
 * Isolated API tests for the local crop helper.
 *
 * Image/canvas/clipboard/download globals are synthetic in-memory stubs. These
 * tests do not launch a browser, decode real user media, upload or download.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  copyLocalCropPng,
  cropVerifiedImage,
  downloadLocalCrop,
} from '../../../plugins/workbench-brand/src/client/studios/restored/visual-chat/image-crop.ts'

function descriptor(value) {
  return { value, configurable: true, writable: true, enumerable: true }
}

function withGlobals(entries, run) {
  const previous = new Map()
  for (const [name, value] of Object.entries(entries)) {
    previous.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
    Object.defineProperty(globalThis, name, descriptor(value))
  }
  return Promise.resolve().then(run).finally(() => {
    for (const [name, old] of previous) {
      if (old) Object.defineProperty(globalThis, name, old)
      else delete globalThis[name]
    }
  })
}

function canvasEnvironment({ naturalWidth = 1000, naturalHeight = 800, decodeError = false } = {}) {
  const calls = { drawImage: [], toBlob: [], canvases: 0, loadedSrc: null }
  class FakeImage {
    naturalWidth = naturalWidth
    naturalHeight = naturalHeight
    decoding = ''
    onload = null
    onerror = null
    set src(value) {
      calls.loadedSrc = value
      queueMicrotask(() => {
        if (decodeError) this.onerror?.(new Error('decode failed'))
        else this.onload?.()
      })
    }
  }
  const document = {
    createElement(tag) {
      assert.equal(tag, 'canvas')
      calls.canvases += 1
      return {
        width: 0,
        height: 0,
        getContext(kind) {
          assert.equal(kind, '2d')
          return {
            drawImage(...args) {
              calls.drawImage.push(args)
            },
          }
        },
        toBlob(callback, type) {
          calls.toBlob.push(type)
          callback(new Blob(['synthetic-png'], { type }))
        },
      }
    },
  }
  return { calls, globals: { Image: FakeImage, document, URL } }
}

test('verified image crop uses safe padded integer bounds and draws only that region', async () => {
  const env = canvasEnvironment()
  await withGlobals(env.globals, async () => {
    const result = await cropVerifiedImage(
      'blob:synthetic-verified-image',
      { x: 0.25, y: 0.25, width: 0.5, height: 0.5 },
      1000,
      800,
    )
    assert.equal(result.ok, true)
    assert.equal(result.value.width, 530)
    assert.equal(result.value.height, 430)
    assert.equal(result.value.left, 235)
    assert.equal(result.value.top, 185)
    assert.equal(result.value.blob.type, 'image/png')
    assert.ok(result.value.blob.size > 0)
    assert.equal(env.calls.loadedSrc, 'blob:synthetic-verified-image')
    assert.equal(env.calls.canvases, 1)
    assert.equal(env.calls.drawImage.length, 1)
    const [image, left, top, width, height, dx, dy, dw, dh] = env.calls.drawImage[0]
    assert.equal(image instanceof env.globals.Image, true)
    assert.deepEqual([left, top, width, height, dx, dy, dw, dh], [235, 185, 530, 430, 0, 0, 530, 430])
    assert.deepEqual(env.calls.toBlob, ['image/png'])
  })
})

test('rejects swapped or resized decoded images and decode failures without canvas output', async () => {
  for (const [env, reason] of [
    [canvasEnvironment({ naturalWidth: 1001, naturalHeight: 800 }), /尺寸已变化/],
    [canvasEnvironment({ naturalWidth: 1000, naturalHeight: 800, decodeError: true }), /无法解码/],
  ]) {
    await withGlobals(env.globals, async () => {
      const result = await cropVerifiedImage(
        'blob:synthetic-verified-image',
        { x: 0.25, y: 0.25, width: 0.5, height: 0.5 },
        1000,
        800,
      )
      assert.equal(result.ok, false)
      assert.match(result.reason, reason)
      assert.equal(env.calls.canvases, 0)
      assert.equal(env.calls.drawImage.length, 0)
    })
  }
})

test('rejects empty, out-of-bounds or invalid regions before loading any image', async () => {
  const env = canvasEnvironment()
  await withGlobals(env.globals, async () => {
    for (const region of [
      { x: 0.2, y: 0.2, width: 0, height: 0.2 },
      { x: -0.01, y: 0.2, width: 0.2, height: 0.2 },
      { x: 0.9, y: 0.2, width: 0.2, height: 0.2 },
      { x: Number.NaN, y: 0.2, width: 0.2, height: 0.2 },
    ]) {
      const result = await cropVerifiedImage('blob:synthetic-verified-image', region, 1000, 800)
      assert.equal(result.ok, false)
      assert.ok(result.reason.length > 0)
    }
    assert.equal(env.calls.loadedSrc, null)
    assert.equal(env.calls.canvases, 0)
  })
})

test('clipboard copies only when image write is available and reports failure honestly', async () => {
  const blob = new Blob(['synthetic-png'], { type: 'image/png' })
  const writes = []
  class FakeClipboardItem {
    constructor(entries) {
      this.entries = entries
    }
  }
  await withGlobals({
    navigator: { clipboard: { write: async (items) => { writes.push(items) } } },
    ClipboardItem: FakeClipboardItem,
  }, async () => {
    assert.equal(await copyLocalCropPng(blob), true)
    assert.equal(writes.length, 1)
    assert.equal(writes[0][0].entries['image/png'], blob)
  })
  await withGlobals({
    navigator: { clipboard: { write: async () => { throw new Error('denied') } } },
    ClipboardItem: FakeClipboardItem,
  }, async () => {
    assert.equal(await copyLocalCropPng(blob), false)
  })
  await withGlobals({ navigator: {} }, async () => {
    assert.equal(await copyLocalCropPng(blob), false)
  })
})

test('download uses an ephemeral object URL, clicks once and schedules revocation', async () => {
  const blob = new Blob(['synthetic-png'], { type: 'image/png' })
  const events = []
  const anchors = []
  const timers = []
  const document = {
    createElement(tag) {
      assert.equal(tag, 'a')
      const anchor = {
        href: '',
        download: '',
        rel: '',
        style: {},
        click() { events.push('click') },
        remove() { events.push('remove') },
      }
      anchors.push(anchor)
      return anchor
    },
    body: { appendChild(node) { events.push('append'); assert.equal(node, anchors[0]) } },
  }
  const URL = {
    createObjectURL(actual) {
      events.push('create')
      assert.equal(actual, blob)
      return 'blob:synthetic-crop'
    },
    revokeObjectURL(url) {
      events.push(`revoke:${url}`)
    },
  }
  const setTimeout = (callback, delay) => {
    timers.push({ callback, delay })
    return 0
  }
  await withGlobals({ document, URL, setTimeout }, async () => {
    assert.equal(downloadLocalCrop(blob, 'test-crop.png'), true)
    assert.equal(timers.length, 1)
    assert.equal(timers[0].delay, 10_000)
    timers[0].callback()
  })
  assert.equal(anchors[0].href, 'blob:synthetic-crop')
  assert.equal(anchors[0].download, 'test-crop.png')
  assert.equal(anchors[0].rel, 'noopener')
  assert.deepEqual(events, ['create', 'append', 'click', 'remove', 'revoke:blob:synthetic-crop'])
  assert.equal(events.at(-1), 'revoke:blob:synthetic-crop')
})

test('download and clipboard helpers never throw when unavailable or denied', async () => {
  const blob = new Blob(['synthetic-png'], { type: 'image/png' })
  await withGlobals({ document: undefined, URL: undefined }, async () => {
    assert.equal(downloadLocalCrop(blob, 'test-crop.png'), false)
  })
  await withGlobals({
    document: { createElement: () => { throw new Error('blocked') } },
    URL: { createObjectURL: () => { throw new Error('blocked') }, revokeObjectURL() {} },
  }, async () => {
    assert.equal(downloadLocalCrop(blob, 'test-crop.png'), false)
  })
})
