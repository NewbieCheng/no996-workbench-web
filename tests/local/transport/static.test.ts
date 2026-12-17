import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_FILES,
  DEFAULT_INDEX_HTML,
  call,
  setupServer,
} from './harness.ts'
import type { Failure } from '../../../shared/workbench-contract.ts'

function errorOf(body: string): Failure {
  return (JSON.parse(body) as { error: Failure }).error
}

test('SPA routes under /workbench fall back to the local index.html with security headers', async (t) => {
  const { server } = await setupServer(t)

  for (const path of ['/workbench/', '/workbench/control', '/workbench/settings/advanced', '/workbench/control?tab=chat']) {
    const result = await call(server.origin, { path })
    assert.equal(result.status, 200, path)
    assert.equal(result.body, DEFAULT_INDEX_HTML, path)
    assert.match(String(result.headers['content-type']), /^text\/html; charset=utf-8/)
    assert.equal(result.headers['cache-control'], 'no-store')
    assert.equal(result.headers['x-content-type-options'], 'nosniff')
    assert.equal(result.headers['x-frame-options'], 'DENY')
    assert.equal(result.headers['referrer-policy'], 'no-referrer')
    assert.equal(result.headers['cross-origin-resource-policy'], 'same-origin')
    assert.equal(result.headers['access-control-allow-origin'], undefined)
    const csp = String(result.headers['content-security-policy'])
    assert.match(csp, /default-src 'none'/)
    assert.match(csp, /script-src 'self'/)
    assert.match(csp, /style-src 'self' 'unsafe-inline'/)
    assert.match(csp, /frame-ancestors 'none'/)
    assert.match(csp, /base-uri 'none'/)
    assert.match(csp, /object-src 'none'/)
    assert.ok(csp.includes(`connect-src 'self' ws://127.0.0.1:${server.port}`))
    assert.equal(csp.includes('unsafe-eval'), false)
  }

  const head = await call(server.origin, { method: 'HEAD', path: '/workbench/control' })
  assert.equal(head.status, 200)
  assert.equal(head.body, '')
  assert.equal(head.headers['content-length'], String(Buffer.byteLength(DEFAULT_INDEX_HTML)))

  // A same-origin Origin header is fine on GET as well.
  const withOrigin = await call(server.origin, { path: '/workbench/', origin: server.origin })
  assert.equal(withOrigin.status, 200)
})

test('redirects for / and /workbench preserve the route surface', async (t) => {
  const { server } = await setupServer(t)
  const root = await call(server.origin, { path: '/' })
  assert.equal(root.status, 302)
  assert.equal(root.headers.location, '/workbench/')
  const bare = await call(server.origin, { path: '/workbench' })
  assert.equal(bare.status, 308)
  assert.equal(bare.headers.location, '/workbench/')
  const withQuery = await call(server.origin, { path: '/workbench?x=1' })
  assert.equal(withQuery.status, 308)
  assert.equal(withQuery.headers.location, '/workbench/?x=1')
})

test('built assets are served; missing assets are 404 and never return HTML', async (t) => {
  const { server } = await setupServer(t, {
    files: { ...DEFAULT_FILES, 'favicon.ico': Buffer.from([0, 1, 2, 3]) },
  })

  const script = await call(server.origin, { path: '/workbench/assets/app.js' })
  assert.equal(script.status, 200)
  assert.equal(script.body, DEFAULT_FILES['assets/app.js'])
  assert.match(String(script.headers['content-type']), /^text\/javascript; charset=utf-8/)
  assert.equal(script.headers['cache-control'], 'no-store')
  assert.equal(script.headers['x-content-type-options'], 'nosniff')
  assert.match(String(script.headers['content-security-policy']), /default-src 'none'/)

  // Assets referenced from the build root also resolve inside staticDir only.
  const rootScript = await call(server.origin, { path: '/assets/app.js' })
  assert.equal(rootScript.status, 200)
  assert.equal(rootScript.body, DEFAULT_FILES['assets/app.js'])

  const style = await call(server.origin, { path: '/workbench/assets/app.css' })
  assert.equal(style.status, 200)
  assert.match(String(style.headers['content-type']), /^text\/css; charset=utf-8/)

  const icon = await call(server.origin, { path: '/favicon.ico' })
  assert.equal(icon.status, 200)
  assert.equal(icon.headers['content-type'], 'image/x-icon')

  for (const path of [
    '/workbench/assets/missing.js',
    '/workbench/assets/missing.css',
    '/workbench/control.js',
    '/assets/missing.js',
    '/workbench/assets/missing.woff2',
    '/missing.json',
  ]) {
    const missing = await call(server.origin, { path })
    assert.equal(missing.status, 404, path)
    assert.equal(errorOf(missing.body).code, 'NOT_FOUND', path)
    assert.match(String(missing.headers['content-type']), /^application\/json/, path)
    assert.equal(missing.body.includes('<!doctype html>'), false, path)
    assert.equal(missing.body.includes('<script'), false, path)
  }
})

test('static serving cannot escape the build directory', async (t) => {
  const { server } = await setupServer(t, {
    siblingFiles: {
      'secret.txt': 'TOP-SECRET-SIBLING-CONTENT',
      'outside.js': 'console.log("outside")',
    },
  })

  const attempts = [
    '/secret.txt',
    '/outside.js',
    '/workbench/../secret.txt',
    '/workbench/%2e%2e/secret.txt',
    '/workbench/%2e%2e%2fsecret.txt',
    '/workbench/..%5csecret.txt',
    '/workbench/%2e%2e/%2e%2e/Windows/win.ini',
    '/workbench/%00secret.txt',
    '/workbench/assets/../../secret.txt',
  ]
  for (const path of attempts) {
    const result = await call(server.origin, { path })
    assert.ok(result.status === 404 || result.status === 400, `${path} -> ${result.status}`)
    assert.equal(result.body.includes('TOP-SECRET-SIBLING-CONTENT'), false, path)
    assert.equal(result.body.includes('outside'), false, path)
    if (result.status === 404) assert.equal(errorOf(result.body).code, 'NOT_FOUND', path)
  }

  const malformed = await call(server.origin, { path: '/workbench/%E0%A4%A' })
  assert.equal(malformed.status, 400)
  assert.equal(errorOf(malformed.body).code, 'INVALID_INPUT')
})

test('static requests still enforce exact Host, Origin and GET/HEAD', async (t) => {
  const { server } = await setupServer(t)

  const wrongHost = await call(server.origin, {
    path: '/workbench/',
    host: 'attacker.example',
    headers: { 'x-forwarded-host': new URL(server.origin).host },
  })
  assert.equal(wrongHost.status, 403)
  assert.equal(errorOf(wrongHost.body).code, 'ORIGIN_DENIED')
  assert.equal(wrongHost.body.includes(DEFAULT_INDEX_HTML), false)

  const wrongOrigin = await call(server.origin, { path: '/workbench/', origin: 'http://attacker.example' })
  assert.equal(wrongOrigin.status, 403)
  assert.equal(errorOf(wrongOrigin.body).code, 'ORIGIN_DENIED')

  const postWithOrigin = await call(server.origin, {
    method: 'POST',
    path: '/workbench/control',
    origin: server.origin,
    json: {},
  })
  assert.equal(postWithOrigin.status, 405)
  assert.equal(errorOf(postWithOrigin.body).code, 'INVALID_INPUT')
  assert.equal(postWithOrigin.headers.allow, 'GET, HEAD')

  const deleteAsset = await call(server.origin, {
    method: 'DELETE',
    path: '/workbench/assets/app.js',
    origin: server.origin,
  })
  assert.equal(deleteAsset.status, 405)

  // A non-safe request without Origin is rejected before the method check.
  const postNoOrigin = await call(server.origin, {
    method: 'POST',
    path: '/workbench/control',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  })
  assert.equal(postNoOrigin.status, 403)
})

test('a missing index.html does not invent page content and does not echo files', async (t) => {
  const { server } = await setupServer(t, { files: { 'assets/app.js': 'export {}\n' } })
  const page = await call(server.origin, { path: '/workbench/control' })
  assert.equal(page.status, 404)
  assert.equal(errorOf(page.body).code, 'NOT_FOUND')
  assert.equal(page.body.includes('<html'), false)
  const asset = await call(server.origin, { path: '/workbench/assets/app.js' })
  assert.equal(asset.status, 200)
})
