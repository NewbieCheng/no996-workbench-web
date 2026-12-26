/**
 * Directed tests for the four visual pages' two-pane default.
 *
 * All receipts, attachment bytes and controller props here are synthetic
 * fixtures marked test-only. Nothing in this file launches DSH, calls a model,
 * reads credentials or stores a real result; fixture data never enters the UI
 * bundle. SSR checks only the controlled presentational shell.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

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

const receipts = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual-chat/receipts.ts')
const channelModule = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual-chat/official-channel.ts')
const paneModule = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual-chat/VisualTwoPane.tsx')
const configModule = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual-chat/config.ts')
const entryModule = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual-chat/VisualStudioEntry.tsx')
const sessionModule = await loadTs('plugins/workbench-brand/src/client/studios/restored/visual-chat/useOfficialImageSession.ts')

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
const digestHex = (bytes) => createHash('sha256').update(bytes).digest('hex')
const DIGEST = digestHex(PNG_MAGIC)
const ATTACHMENT_ID = `sha256:${DIGEST}`

function fixtureRef(patch = {}) {
  return {
    attachmentId: ATTACHMENT_ID,
    mediaType: 'image/png',
    bytes: PNG_MAGIC.byteLength,
    width: 1024,
    height: 1024,
    name: 'codex-generated.png',
    ...patch,
  }
}

function fixtureToolCall(callId, name = 'codex_image_generate', turn = 1) {
  return { type: 'event', event: { type: 'tool/call', seq: 10, data: { callId, name, turn, step: 1, arguments: '{}' } } }
}

function fixtureToolResult(callId, content, isError = false, seq = 11, turn = 1) {
  return {
    type: 'event',
    event: {
      type: 'tool/result',
      seq,
      data: { turn, step: 1, message: { toolCallId: callId, role: 'tool', isError, content } },
    },
  }
}

function fixtureImageResult(callId, ref = fixtureRef(), seq = 11, turn = 1) {
  return fixtureToolResult(callId, [
    { type: 'text', text: 'Generated a 1024x1024 image.' },
    { type: 'image', attachment: ref },
  ], false, seq, turn)
}

function fixtureUserImage(ref = fixtureRef(), seq = 3) {
  return {
    type: 'event',
    event: {
      type: 'user/message',
      seq,
      data: { role: 'user', content: [{ type: 'text', text: '这是我有权使用的参考图' }, { type: 'image', attachment: ref }] },
    },
  }
}

/* --------------------------- receipts: extraction -------------------------- */

test('extractImageEvidence accepts only a verified image content block from a matched codex_image_generate tool call', () => {
  const evidence = receipts.extractImageEvidence([
    fixtureToolCall('call-1'),
    fixtureImageResult('call-1', fixtureRef({ width: 1536, height: 1024 })),
  ])
  assert.equal(evidence.images.length, 1)
  assert.equal(evidence.failures.length, 0)
  assert.equal(evidence.images[0].toolCallId, 'call-1')
  assert.equal(evidence.images[0].attachment.attachmentId, ATTACHMENT_ID)
  assert.deepEqual(evidence.images[0].attachment, fixtureRef({ width: 1536, height: 1024 }))
  assert.equal(evidence.images[0].receipt.attachmentId, ATTACHMENT_ID)
  assert.equal(evidence.images[0].receipt.simulated, undefined)
  assert.equal(evidence.images[0].seq, 11)
  assert.equal(evidence.images[0].turn, 1)
  assert.equal(evidence.latestSeq, 11)
})

test('extractImageEvidence ignores other tools, unmatched results and text-only plans', () => {
  const otherTool = receipts.extractImageEvidence([
    fixtureToolCall('call-other', 'skill'),
    fixtureImageResult('call-other'),
  ])
  assert.equal(otherTool.images.length, 0)
  assert.equal(otherTool.failures.length, 0)

  const unmatched = receipts.extractImageEvidence([fixtureImageResult('call-missing')])
  assert.equal(unmatched.images.length, 0)
  assert.equal(unmatched.failures.length, 0)

  const textOnly = receipts.extractImageEvidence([
    fixtureToolCall('call-text'),
    fixtureToolResult('call-text', [{ type: 'text', text: '已生成文字方案：主标题、副标题' }]),
  ])
  assert.equal(textOnly.images.length, 0)
  assert.equal(textOnly.failures.length, 1)
  assert.equal(textOnly.failures[0].kind, 'unverified')
  assert.match(textOnly.failures[0].message, /没有可核验的图片附件/)
})

test('extractImageEvidence rejects simulated receipts and malformed references', () => {
  const simulatedRecord = {
    type: 'event',
    event: {
      type: 'tool/result', seq: 12,
      data: { turn: 1, simulated: true, message: { toolCallId: 'call-sim', isError: false, content: [{ type: 'image', attachment: fixtureRef() }] } },
    },
  }
  const simulated = receipts.extractImageEvidence([fixtureToolCall('call-sim'), simulatedRecord])
  assert.equal(simulated.images.length, 0)
  assert.equal(simulated.failures[0].kind, 'unverified')

  for (const badRef of [
    fixtureRef({ attachmentId: 'sha256:not-a-digest' }),
    fixtureRef({ attachmentId: `sha256:${DIGEST.toUpperCase()}` }),
    fixtureRef({ mediaType: 'text/html' }),
    fixtureRef({ bytes: 0 }),
    fixtureRef({ width: 0 }),
    fixtureRef({ height: -1 }),
    fixtureRef({ bytes: 100 * 1024 * 1024 }),
  ]) {
    const result = receipts.extractImageEvidence([
      fixtureToolCall('call-bad'),
      fixtureToolResult('call-bad', [{ type: 'image', attachment: badRef }]),
    ])
    assert.equal(result.images.length, 0, `invalid attachment ref must never produce an image: ${JSON.stringify(badRef)}`)
    assert.equal(result.failures.length >= 1, true)
    assert.equal(result.failures.every((failure) => failure.kind === 'unverified'), true)
  }
})

test('extractImageEvidence classifies real tool failures instead of treating them as results', () => {
  const cases = [
    ['ChatGPT subscription is not signed in', 'auth_required'],
    ['quota exhausted for this window', 'quota_exhausted'],
    ['fetch failed: ECONNRESET', 'network'],
    ['invalid_request: bad size', 'invalid_input'],
    ['something else broke', 'unknown'],
  ]
  for (const [reason, kind] of cases) {
    const result = receipts.extractImageEvidence([
      fixtureToolCall('call-fail'),
      fixtureToolResult('call-fail', [{ type: 'text', text: reason }], true),
    ])
    assert.equal(result.images.length, 0)
    assert.equal(result.failures.length, 1)
    assert.equal(result.failures[0].kind, kind, reason)
  }
})

test('extractImageEvidence collects real user-uploaded image references separately from generated results', () => {
  const referenceRef = fixtureRef({ attachmentId: `sha256:${'b'.repeat(64)}`, width: 800, height: 600 })
  const evidence = receipts.extractImageEvidence([
    fixtureUserImage(referenceRef),
    fixtureUserImage(referenceRef),
    fixtureToolCall('call-1'),
    fixtureImageResult('call-1'),
  ])
  assert.deepEqual(evidence.referenceImages, [referenceRef])
  assert.equal(evidence.images.length, 1)
})

test('latestVerifiedImage picks by durable event sequence, not array position', () => {
  const a = { attachment: fixtureRef({ attachmentId: `sha256:${'a'.repeat(64)}` }), receipt: {}, toolCallId: 'a', seq: 5 }
  const b = { attachment: fixtureRef({ attachmentId: `sha256:${'b'.repeat(64)}` }), receipt: {}, toolCallId: 'b', seq: 9 }
  assert.equal(receipts.latestVerifiedImage([a, b]).toolCallId, 'b')
  assert.equal(receipts.latestVerifiedImage([b, a]).toolCallId, 'b')
  assert.equal(receipts.latestVerifiedImage([]), null)
})

/* ------------------------ receipts: attachments ---------------------------- */

test('verifyAttachmentResponse accepts real image bytes matching the reference, size, magic and digest', () => {
  const ref = fixtureRef()
  const response = { attachment: ref, data: PNG_MAGIC.toString('base64') }
  const good = receipts.verifyAttachmentResponse(ref, response, DIGEST)
  assert.equal(good.ok, true)
  assert.equal(good.digestVerified, true)
  assert.deepEqual(Buffer.from(good.bytes), PNG_MAGIC)

  assert.equal(receipts.verifyAttachmentResponse(ref, response, null).ok, true)
  assert.equal(receipts.verifyAttachmentResponse(ref, response, 'c'.repeat(64)).ok, false)
  assert.equal(receipts.verifyAttachmentResponse(ref, response, 'c'.repeat(64)).code, 'DIGEST_MISMATCH')
})

test('verifyAttachmentResponse rejects tampered, short, wrong-type or mismatched attachments', () => {
  const ref = fixtureRef()
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  const wrongMagic = receipts.verifyAttachmentResponse(ref, { attachment: ref, data: jpeg.toString('base64') }, DIGEST)
  assert.equal(wrongMagic.ok, false)
  assert.equal(wrongMagic.code, 'MEDIA_MISMATCH')

  const short = receipts.verifyAttachmentResponse(ref, { attachment: ref, data: Buffer.from([0x89, 0x50]).toString('base64') }, DIGEST)
  assert.equal(short.ok, false)
  assert.equal(short.code, 'BYTES_MISMATCH')

  const changedRef = receipts.verifyAttachmentResponse(ref, { attachment: { ...ref, width: 1 }, data: PNG_MAGIC.toString('base64') }, DIGEST)
  assert.equal(changedRef.ok, false)
  assert.equal(changedRef.code, 'ATTACHMENT_MISMATCH')

  for (const bad of [null, {}, { attachment: ref, data: '***not-base64***' }, { attachment: ref, data: 12 }]) {
    assert.equal(receipts.verifyAttachmentResponse(ref, bad, DIGEST).ok, false)
  }
  assert.equal(receipts.sniffImageMediaType(jpeg), 'image/jpeg')
  assert.equal(receipts.sniffImageMediaType(Buffer.from('GIF89a')), 'image/gif')
  assert.equal(receipts.sniffImageMediaType(Buffer.from('RIFF0000WEBP')), 'image/webp')
  assert.equal(receipts.sniffImageMediaType(Buffer.from('<html>')), null)
})

test('file names and byte formatting reflect the verified media type', () => {
  assert.equal(receipts.downloadFileName('product-images', 3, 'image/png'), 'no996-product-images-v3.png')
  assert.equal(receipts.downloadFileName('poster-remake', 1, 'image/jpeg'), 'no996-poster-remake-v1.jpg')
  assert.equal(receipts.downloadFileName('detail-page', 2, 'image/webp'), 'no996-detail-page-v2.webp')
  assert.equal(receipts.formatImageBytes(512), '512 B')
  assert.equal(receipts.formatImageBytes(2048), '2.0 KB')
  assert.equal(receipts.formatImageBytes(3 * 1024 * 1024), '3.00 MB')
  assert.equal(receipts.formatImageBytes(0), '未知大小')
})

/* ----------------------- official RPC channel ------------------------------ */

test('official channel creates only a no996-image official session and sends no prompt', async () => {
  const calls = []
  const channel = channelModule.createOfficialVisualImageChannel(async (method, args) => {
    calls.push([method, args])
    if (method === 'session/create') return { sessionId: 'session-fixture-1', agentPreset: 'no996-image' }
    throw new Error(`unexpected ${method}`)
  })
  const created = await channel.createSession()
  assert.equal(created.sessionId, 'session-fixture-1')
  assert.equal(calls.length, 1)
  assert.equal(calls[0][0], 'session/create')
  assert.deepEqual(calls[0][1], { request: { agentPreset: 'no996-image' } })
  assert.equal(calls.some(([method]) => method === 'session/prompt'), false)

  const wrongPreset = channelModule.createOfficialVisualImageChannel(async () => ({ sessionId: 's2', agentPreset: 'default' }))
  await assert.rejects(() => wrongPreset.createSession(), /未按「no996-image」预设创建/)
  const noId = channelModule.createOfficialVisualImageChannel(async () => ({}))
  await assert.rejects(() => noId.createSession(), /未返回有效的 sessionId/)
})

test('official channel reads state, paged events and exact-session cancel without mutating anything', async () => {
  const calls = []
  const pages = [
    { cursor: 50, hasMore: true, records: [{ type: 'event', event: { type: 'tool/result', seq: 41, data: {} } }, { type: 'event', event: { type: 'tool/call', seq: 40, data: {} } }] },
    { cursor: 50, hasMore: false, records: [{ type: 'event', event: { type: 'user/message', seq: 20, data: {} } }, { type: 'event', event: { type: 'tool/result', seq: 40, data: {} } }] },
  ]
  const channel = channelModule.createOfficialVisualImageChannel(async (method, args) => {
    calls.push([method, args])
    if (method === 'session/state') return { running: true, active: true, cursor: 50, pendingInput: [] }
    if (method === 'session/events') return pages[calls.filter(([name]) => name === 'session/events').length - 1]
    if (method === 'session/cancel') return { accepted: true }
    throw new Error(`unexpected ${method}`)
  })
  const state = await channel.readState('sess-9')
  assert.deepEqual(state, { running: true, active: true, cursor: 50, waitingInput: false })
  const events = await channel.readEvents('sess-9')
  assert.equal(events.truncated, false)
  assert.equal(events.cursor, 50)
  assert.deepEqual(events.records.map((record) => record.event.seq), [20, 40, 41])
  const eventCalls = calls.filter(([method]) => method === 'session/events')
  assert.equal(eventCalls.length, 2)
  assert.deepEqual(eventCalls[0][1], { request: { address: { kind: 'session', sessionId: 'sess-9' }, maxMessages: 100 } })
  assert.equal(eventCalls[1][1].request.beforeSeq, 40)
  await channel.cancel('sess-9')
  assert.deepEqual(calls.at(-1), ['session/cancel', { request: { sessionId: 'sess-9' } }])
  assert.equal(calls.some(([method]) => /prompt|create/.test(method)), false)
})

test('official channel verifies attachment bytes through session/attachment and rejects tampering', async () => {
  const ref = fixtureRef()
  const calls = []
  const channel = channelModule.createOfficialVisualImageChannel(async (method, args) => {
    calls.push([method, args])
    return { attachment: ref, data: PNG_MAGIC.toString('base64') }
  })
  const loaded = await channel.loadAttachment('sess-1', ref)
  assert.equal(loaded.ok, true)
  assert.equal(loaded.digestVerified, true)
  assert.deepEqual(calls, [['session/attachment', { request: { sessionId: 'sess-1', attachment: ref } }]])

  const tampered = channelModule.createOfficialVisualImageChannel(async () => {
    const bytes = Buffer.from(PNG_MAGIC)
    bytes[bytes.length - 1] ^= 0xff
    return { attachment: ref, data: bytes.toString('base64') }
  })
  const rejected = await tampered.loadAttachment('sess-1', ref)
  assert.equal(rejected.ok, false)
  assert.equal(rejected.code, 'DIGEST_MISMATCH')

  const thrown = channelModule.createOfficialVisualImageChannel(async () => { throw new Error('HTTP 401 not signed in') })
  const failed = await thrown.loadAttachment('sess-1', ref)
  assert.equal(failed.ok, false)
  assert.equal(failed.code, 'ATTACHMENT_READ_FAILED')
  assert.match(failed.message, /HTTP 401 not signed in/)
})

test('the image channel module never contains a prompt sender or model request', () => {
  const source = readFileSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/restored/visual-chat/official-channel.ts'), 'utf8')
  assert.equal(source.includes('session/prompt'), false)
  assert.equal(source.includes('session/wait'), false)
  assert.equal(/fetch\s*\(/.test(source), false)
  assert.equal(source.includes('api.openai.com'), false)
  assert.equal(source.includes('localStorage'), false)
})

/* ---------------------------- SSR presentational --------------------------- */

function makeSession(patch = {}) {
  return {
    entryAvailable: true,
    gateRequired: false,
    sessionId: null,
    creating: false,
    restoring: false,
    running: false,
    images: [],
    references: [],
    issue: null,
    runNote: null,
    notice: null,
    eventsError: null,
    truncated: false,
    confirmRights: false,
    gateMet: true,
    heldCount: 0,
    startOrOpen: () => {},
    openDock: () => {},
    refresh: () => {},
    cancelRun: () => {},
    setConfirmRights: () => {},
    ...patch,
  }
}

function fixtureDisplayImage(id = 'img-1', width = 1024, height = 1024, seq = 11) {
  return {
    id: ATTACHMENT_ID,
    attachmentId: ATTACHMENT_ID,
    attachment: fixtureRef({ width, height }),
    receipt: { attachmentId: ATTACHMENT_ID, bytes: PNG_MAGIC.byteLength, mediaType: 'image/png', size: `${width}x${height}`, requestedModel: 'test-fixture' },
    toolCallId: `call-${id}`,
    seq,
    turn: 1,
    objectUrl: `blob:test-fixture-${id}`,
    ...(width !== 1024 || height !== 1024 ? {} : {}),
  }
}

function renderPane(pageId, session, extra = {}) {
  return renderToStaticMarkup(React.createElement(paneModule.VisualTwoPane, {
    pageId,
    title: configModule.visualTwoPaneCopy(pageId).title,
    session,
    onOpenLegacy: () => {},
    ...extra,
  }))
}

test('SSR: default four pages render honest empty states with no images, composer or progress fabrication', () => {
  for (const pageId of ['product-images', 'posters', 'poster-remake', 'detail-page']) {
    const copy = configModule.visualTwoPaneCopy(pageId)
    const html = renderPane(pageId, makeSession())
    assert.ok(html.includes('data-vc-page="' + pageId + '"'))
    assert.ok(html.includes('data-vc-two-pane=""'))
    assert.ok(html.includes('data-vc-pane="chat"'))
    assert.ok(html.includes('data-vc-pane="result"'))
    assert.ok(html.includes('官方 AI 对话'))
    assert.ok(html.includes('开始官方对话'))
    assert.ok(html.includes('data-visual-open-legacy=""'))
    assert.ok(html.includes(copy.legacyLabel))
    assert.equal((html.match(/<textarea\b/g) ?? []).length, 0, `${pageId} has no inline form or composer`)
    assert.equal((html.match(/<img\b/g) ?? []).length, 0, `${pageId} shows no image without a verified attachment`)
    assert.equal(/<(progress|canvas|video)\b/i.test(html), false)
    assert.match(html, /data-vc-mobile-tab="result"/)
    assert.match(html, /data-vc-mobile-tab="chat"/)
    assert.equal(/已生成|生成成功|%/.test(html), false, `${pageId} never fabricates progress or completion`)
  }
})

test('SSR: missing host entry reports the limitation without hiding the layout', () => {
  const html = renderPane('product-images', makeSession({ entryAvailable: false }))
  assert.ok(html.includes('data-vc-entry-missing=""'))
  assert.ok(html.includes('当前宿主未提供打开官方对话分屏的入口'))
  assert.ok(html.includes('当前宿主无官方对话入口'))
  assert.match(html, /<button\b(?=[^>]*data-vc-action="start")(?=[^>]*disabled="")[^>]*>/)
  assert.ok(html.includes('data-vc-empty="no-session"'))
  assert.ok(html.includes('当前无法接入官方生图'))
  assert.equal(html.includes('<img'), false)
})

test('SSR: verified versions render the latest by default with real attachment provenance and actions', () => {
  const first = fixtureDisplayImage('img-1', 1024, 1024, 11)
  const second = { ...fixtureDisplayImage('img-2', 1536, 1024, 21), id: `sha256:${'b'.repeat(64)}`, attachmentId: `sha256:${'b'.repeat(64)}` }
  const html = renderPane('product-images', makeSession({ sessionId: 'session-test', images: [first, second] }))
  assert.ok(html.includes('data-vc-versions=""'))
  assert.equal((html.match(/data-verified-thumb=/g) ?? []).length, 2)
  assert.equal((html.match(/data-verified-image=/g) ?? []).length, 1, 'only the selected stage image is rendered')
  assert.ok(html.includes(`data-verified-image="${second.id}"`), 'the newest verified version is shown first')
  assert.ok(html.includes('data-vc-version="1"'))
  assert.ok(html.includes('data-vc-version="2"'))
  assert.ok(html.includes('第 2 版'))
  assert.ok(html.includes('1536×1024'))
  assert.ok(html.includes('回执附件 sha256:'))
  assert.match(html, /<button\b(?![^>]*disabled="")(?=[^>]*data-vc-action="download")[^>]*>/)
  assert.match(html, /<button\b(?![^>]*disabled="")(?=[^>]*data-vc-action="fullscreen")[^>]*>/)
  assert.match(html, /<button\b(?![^>]*disabled="")(?=[^>]*data-vc-action="refresh")[^>]*>/)
  assert.equal(html.includes('data-vc-waiting'), false)
})

test('SSR: running keeps the previous verified image and never paints a fake new result', () => {
  const previous = fixtureDisplayImage('img-1')
  const html = renderPane('product-images', makeSession({ sessionId: 'session-test', running: true, images: [previous] }))
  assert.ok(html.includes(`data-verified-image="${ATTACHMENT_ID}"`))
  assert.ok(html.includes('官方会话正在运行'))
  assert.ok(html.includes('旧版不会被清空'))
  assert.match(html, /data-vc-page="product-images" data-vc-mobile="result" data-vc-two-pane="" data-vc-session="bound" data-vc-running="true"/)
  assert.match(html, /data-vc-action="cancel"/)
  assert.equal((html.match(/data-verified-image=/g) ?? []).length, 1)
  assert.equal(html.includes('data-vc-waiting'), false)

  const waiting = renderPane('detail-page', makeSession({ sessionId: 'session-test', running: true }))
  assert.ok(waiting.includes('data-vc-waiting="running"'))
  assert.ok(waiting.includes('等待官方会话返回'))
  assert.equal(waiting.includes('<img'), false)
  assert.equal(waiting.includes('%'), false)
})

test('SSR: classified failures and session notices are alert-honest and keep prior images', () => {
  const previous = fixtureDisplayImage('img-1')
  const html = renderPane('product-images', makeSession({
    sessionId: 'session-test',
    images: [previous],
    issue: { kind: 'auth_required', message: 'Codex 订阅未登录或认证已失效，请前往官方设置重新连接账号。', seq: 22 },
    notice: { tone: 'error', message: '无法开始官方生图会话：官方会话服务拒绝了请求' },
    eventsError: '暂时无法读取官方会话状态/事件：网络异常',
  }))
  assert.match(html, /data-vc-issue="auth_required"/)
  assert.ok(html.includes('role="alert"'))
  assert.ok(html.includes('Codex 订阅未登录或认证已失效'))
  assert.ok(html.includes('无法开始官方生图会话'))
  assert.ok(html.includes('暂时无法读取官方会话状态/事件'))
  assert.ok(html.includes(`data-verified-image="${ATTACHMENT_ID}"`), 'a failed round must not delete the previous verified image')
})

test('SSR: poster remake holds every returned image until rights are confirmed and a real reference is present', () => {
  const result = fixtureDisplayImage('img-1')
  const reference = {
    ...fixtureDisplayImage('ref-1'),
    id: `sha256:${'c'.repeat(64)}`,
    attachmentId: `sha256:${'c'.repeat(64)}`,
    attachment: fixtureRef({ attachmentId: `sha256:${'c'.repeat(64)}`, width: 800, height: 600 }),
    toolCallId: 'user-reference',
    objectUrl: 'blob:test-fixture-ref-1',
  }
  const unconfirmed = renderPane('poster-remake', makeSession({ gateRequired: true, sessionId: 's', heldCount: 1, images: [result] }))
  assert.equal(unconfirmed.includes('<img'), false)
  assert.match(unconfirmed, /data-vc-gate="confirm"/)
  assert.ok(unconfirmed.includes('已收到 1 张真实返回图片'))
  assert.match(unconfirmed, /data-vc-action="confirm-rights"/)

  const noReference = renderPane('poster-remake', makeSession({
    gateRequired: true, confirmRights: true, sessionId: 's', images: [result], heldCount: 1, gateMet: false,
  }))
  assert.equal(noReference.includes('<img'), false)
  assert.match(noReference, /data-vc-gate="reference"/)
  assert.ok(noReference.includes('等待授权参考图'))

  const confirmed = renderPane('poster-remake', makeSession({
    gateRequired: true, confirmRights: true, sessionId: 's', images: [result], references: [reference], gateMet: true,
  }))
  assert.equal(confirmed.includes('data-vc-gate='), false)
  assert.ok(confirmed.includes(`data-verified-image="${ATTACHMENT_ID}"`))
  assert.ok(confirmed.includes('data-vc-references=""'))
  assert.ok(confirmed.includes('data-vc-reference="1"'))
  assert.ok(confirmed.includes('授权参考图（来自本会话官方附件）'))
  assert.equal((confirmed.match(/data-verified-thumb=/g) ?? []).length, 2, 'result and reference each have a verified thumbnail')
})

test('SSR: detail page attaches each verified screen and marks a real tall image for whole-page scroll', () => {
  const tall = fixtureDisplayImage('img-tall', 750, 1600, 12)
  const html = renderPane('detail-page', makeSession({ sessionId: 's', images: [tall] }))
  assert.ok(html.includes('data-vc-stage-tall="true"'))
  assert.ok(html.includes('画面 1'))
  assert.ok(html.includes('1600'))
  assert.ok(html.includes('按屏制作/重做时，每张真实返回的画面都会保留为独立已核验画面'))
  assert.ok(html.includes('整张长图在可滚动视图里完整展示'))
  assert.equal(html.includes('data-vc-gate='), false)
})

test('SSR: the default two-pane exposes manual plan, draft/version save, honest export and the history view', () => {
  // Without the workbench props the shell stays presentational (legacy tests
  // and the direct-pane surface must not gain a second form silently).
  assert.equal(renderPane('product-images', makeSession()).includes('data-vc-plan-editor'), false)

  const historyView = React.createElement('div', { 'data-history-fixture': '' }, '历史视图')
  const html = renderPane('product-images', makeSession(), {
    workbench: {
      view: 'work',
      onViewChange: () => {},
      historyCount: 3,
      plan: '手动方案：保留杯身，只改光影',
      onPlanChange: () => {},
      onSaveDraft: () => {},
      onSaveVersion: () => {},
      onExportDraft: () => {},
      saving: false,
      notice: '已保存到当前空间。',
      persistError: '草稿已在其他窗口更新',
      historyView,
    },
  })
  assert.ok(html.includes('data-vc-plan-editor=""'))
  assert.ok(html.includes('data-vc-plan-input=""'))
  assert.ok(html.includes('手动方案：保留杯身，只改光影'))
  assert.ok(html.includes('data-vc-action="save-draft"'))
  assert.ok(html.includes('data-vc-action="save-version"'))
  assert.ok(html.includes('data-vc-action="export-draft"'))
  assert.ok(html.includes('历史 (3)'))
  assert.ok(html.includes('已保存到当前空间。'))
  assert.ok(html.includes('草稿已在其他窗口更新'))
  assert.equal(html.includes('data-history-fixture'), false, 'the work view does not mount the history view')
  assert.ok(html.includes('只通过官方对话完成'))
  assert.ok(html.includes('导出是文字与引用清单'))
  const chatPane = html.slice(html.indexOf('data-vc-pane="chat"'), html.indexOf('data-vc-pane="result"'))
  assert.equal(chatPane.includes('<textarea'), false, 'the official chat pane never gains a composer')

  const historyHtml = renderPane('product-images', makeSession(), {
    workbench: {
      view: 'history',
      onViewChange: () => {},
      historyCount: 3,
      plan: '',
      onPlanChange: () => {},
      historyView,
    },
  })
  assert.ok(historyHtml.includes('data-vc-history=""'))
  assert.ok(historyHtml.includes('data-history-fixture=""'))
  assert.ok(historyHtml.includes('历史视图'))
  assert.equal(historyHtml.includes('data-vc-two-pane=""'), false, 'the history view replaces the two-pane layout')
})

test('entry SSR defers the legacy workbench behind the explicit link for the four pages', () => {
  for (const pageId of ['product-images', 'posters', 'poster-remake', 'detail-page']) {
    const title = configModule.visualTwoPaneCopy(pageId).title
    const html = renderToStaticMarkup(React.createElement(entryModule.VisualStudioEntry, {
      pageId,
      title,
      legacy: React.createElement('div', { 'data-legacy-fixture': '' }, '旧版文字方案表单'),
    }))
    assert.ok(html.includes('data-vc-two-pane=""'))
    assert.ok(html.includes('data-visual-open-legacy=""'))
    assert.equal(html.includes('data-legacy-fixture='), false, 'legacy workbench is not mounted by default')
    assert.equal(html.includes('旧版文字方案表单'), false)
    // The default path now owns a manual text-plan editor; the chat pane must
    // still contain no composer.
    assert.equal((html.match(/<textarea\b/g) ?? []).length, 1)
    assert.ok(html.includes('data-vc-plan-editor=""'))
    assert.ok(html.includes('data-vc-plan-input=""'))
    const chatPane = html.slice(html.indexOf('data-vc-pane="chat"'), html.indexOf('data-vc-pane="result"'))
    assert.equal(chatPane.includes('<textarea'), false)
  }
})

test('posters uses the two-pane route without the reference-image remake gate', () => {
  for (const pageId of ['product-images', 'posters', 'detail-page']) {
    assert.equal(sessionModule.visualPageRequiresReferenceRights(pageId), false, `${pageId} needs no reference-image rights gate`)
  }
  assert.equal(sessionModule.visualPageRequiresReferenceRights('poster-remake'), true)

  const copy = configModule.visualTwoPaneCopy('posters')
  assert.ok(copy.title.includes('模板海报'))
  assert.ok(copy.legacyLabel.includes('模板选择'))
  assert.ok(copy.chatLead.includes('旧版入口'))
  assert.ok(copy.chatLead.includes('官方对话'))
  assert.ok(copy.emptyDesc.includes('模板选择'))
  assert.ok(copy.emptyDesc.includes('文字方案'))
  assert.ok(copy.emptyDesc.includes('核验'))

  const empty = renderPane('posters', makeSession())
  assert.equal(empty.includes('data-vc-gate='), false, 'posters must not show the remake rights/reference gate')
  assert.equal(empty.includes('data-vc-action="confirm-rights"'), false)
  assert.equal(empty.includes('data-vc-references='), false)
  assert.equal(empty.includes('<img'), false, 'text plans are never rendered as images')
  assert.ok(empty.includes('还没有已核验图片'))
  assert.ok(empty.includes('data-visual-open-legacy=""'))
  assert.ok(empty.includes(copy.legacyLabel))
  assert.ok(empty.includes(copy.headHint))

  const verified = fixtureDisplayImage('img-1', 1024, 1536, 11)
  const withImage = renderPane('posters', makeSession({ sessionId: 's', images: [verified] }))
  assert.equal(withImage.includes('data-vc-gate='), false, 'verified posters images are not held for a reference photo')
  assert.ok(withImage.includes(`data-verified-image="${ATTACHMENT_ID}"`))
  assert.ok(withImage.includes('模板海报 · 第 1 版'))
  assert.ok(withImage.includes('1024×1536'))
  assert.equal(withImage.includes('data-vc-references='), false)
})
