/**
 * Knowledge Host HTTP — read-only raw image route used by the Markdown reader.
 *
 * Covers owner auth, image type + magic-byte checks, ETag/304 revalidation,
 * SVG sandbox CSP, size limit, missing files, archive/private paths and
 * path-escape refusal. No real profile or user data: every test uses an OS
 * temp library root.
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-knowledge/host-raw-image.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  bootstrapLibrary, createLab, loadKnowledgeHost, setEnv, waitMeta, mkdir,
} from './helpers.mjs'

const hostModule = await loadKnowledgeHost()
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

async function setup(t) {
  const lab = await createLab(t)
  const dataRoot = join(lab.temp, 'library')
  setEnv(t, {
    NO996_KNOWLEDGE_SETTINGS_DIR: join(lab.temp, 'settings'),
    DSH_HOME: join(lab.temp, 'dsh-home'),
  })
  const host = await lab.mount(hostModule, { config: { dataRoot } })
  await waitMeta(host, (m) => m.configured === true)
  await bootstrapLibrary(host)
  const dir = join(dataRoot, '01-关于我', '07-表达与写作风格')
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'preview.png'), PNG)
  await writeFile(join(dir, 'fake.png'), 'not an image at all')
  await writeFile(join(dir, 'note.md'), '# 说明\n')
  await writeFile(join(dir, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>')
  await writeFile(join(dir, 'bad.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
  return { lab, host, dataRoot, dir }
}

function rawUrl(host, rel) {
  return `${host.origin}${host.api(`/raw?rel=${encodeURIComponent(rel)}`)}`
}

function rawFetch(host, rel, { peer = 'owner', headers = {} } = {}) {
  const finalHeaders = { origin: host.origin, ...headers }
  if (peer) finalHeaders['x-test-peer'] = peer
  return fetch(rawUrl(host, rel), { headers: finalHeaders })
}

test('raw image: owner-only, real bytes + headers, ETag revalidation, updated file invalidates ETag', async (t) => {
  const { host, dir } = await setup(t)
  const rel = '01-关于我/07-表达与写作风格/preview.png'

  const unauth = await rawFetch(host, rel, { peer: null })
  assert.equal(unauth.status, 401)
  const guest = await rawFetch(host, rel, { peer: 'guest' })
  assert.equal(guest.status, 403)

  const ok = await rawFetch(host, rel)
  assert.equal(ok.status, 200)
  assert.equal(ok.headers.get('content-type'), 'image/png')
  assert.equal(ok.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(ok.headers.get('cache-control'), 'private, max-age=0, must-revalidate')
  const etag = ok.headers.get('etag')
  assert.match(etag ?? '', /^"[a-f0-9]{64}"$/)
  assert.deepEqual(Buffer.from(await ok.arrayBuffer()), PNG)

  const cached = await rawFetch(host, rel, { headers: { 'if-none-match': etag } })
  assert.equal(cached.status, 304)
  assert.equal(cached.headers.get('etag'), etag)
  assert.equal((await cached.arrayBuffer()).byteLength, 0)

  // Replacing the file changes the ETag so the browser revalidates to the new image.
  const next = Buffer.concat([PNG, Buffer.from([0x00])])
  await writeFile(join(dir, 'preview.png'), next)
  const changed = await rawFetch(host, rel, { headers: { 'if-none-match': etag } })
  assert.equal(changed.status, 200)
  assert.notEqual(changed.headers.get('etag'), etag)
  assert.deepEqual(Buffer.from(await changed.arrayBuffer()), next)
})

test('raw image: rejects non-images, spoofed bytes, svg scripts, traversal/private paths, missing and oversized files', async (t) => {
  const { host, dataRoot, dir } = await setup(t)

  const md = await rawFetch(host, '01-关于我/07-表达与写作风格/note.md')
  assert.equal(md.status, 415)
  assert.equal((await md.json()).error.code, 'UNSUPPORTED_MEDIA_TYPE')

  const fake = await rawFetch(host, '01-关于我/07-表达与写作风格/fake.png')
  assert.equal(fake.status, 415)

  const svg = await rawFetch(host, '01-关于我/07-表达与写作风格/logo.svg')
  assert.equal(svg.status, 200)
  assert.equal(svg.headers.get('content-type'), 'image/svg+xml')
  assert.match(svg.headers.get('content-security-policy') ?? '', /sandbox/)
  const badSvg = await rawFetch(host, '01-关于我/07-表达与写作风格/bad.svg')
  assert.equal(badSvg.status, 415)

  for (const rel of ['../outside.png', '/etc/passwd.png', '01-关于我/../../secret.png', 'C:/secret.png', '.no996/host.lock', '']) {
    const res = await rawFetch(host, rel)
    assert.ok([400, 404].includes(res.status), `${rel} refused, got ${res.status}`)
  }

  const missing = await rawFetch(host, '01-关于我/07-表达与写作风格/nope.png')
  assert.equal(missing.status, 404)
  assert.equal((await missing.json()).error.code, 'ASSET_NOT_FOUND')

  const big = Buffer.alloc(8 * 1024 * 1024 + 1)
  PNG.copy(big)
  await writeFile(join(dir, 'big.png'), big)
  const oversized = await rawFetch(host, '01-关于我/07-表达与写作风格/big.png')
  assert.equal(oversized.status, 413)
  assert.equal((await oversized.json()).error.code, 'OVERSIZED_ASSET')

  // A file outside the library with the same name is unreachable through the route.
  await writeFile(join(dataRoot, 'outside.png'), PNG)
  const escaped = await rawFetch(host, '../outside.png')
  assert.ok([400, 403, 404].includes(escaped.status))
})

test('raw image: reading stays available when the library is locked read-only by another instance', async (t) => {
  const { host, lab, dataRoot } = await setup(t)
  const second = await lab.mount(hostModule, { config: { dataRoot } })
  const meta = await waitMeta(second, (m) => m.configured === true && m.readOnly === true)
  assert.equal(meta.readOnly, true)
  const res = await rawFetch(second, '01-关于我/07-表达与写作风格/preview.png')
  assert.equal(res.status, 200)
  assert.deepEqual(Buffer.from(await res.arrayBuffer()), PNG)
  assert.equal((await rawFetch(host, '01-关于我/07-表达与写作风格/preview.png')).status, 200)
})
