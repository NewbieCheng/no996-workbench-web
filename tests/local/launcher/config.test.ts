import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(fileURLToPath(new URL('../../..', import.meta.url)))

function normalizePath(value: string): string {
  const normalized = resolve(value).replace(/\\/g, '/')
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}

test('vite.local.config.ts: isolated /workbench/ base, local-entry plugin, no legacy proxy or ports', async () => {
  const module = await import('../../../vite.local.config.ts')
  const factory = module.default
  assert.equal(typeof factory, 'function', '配置应导出函数形式的 defineConfig')
  const config = factory({ mode: 'local-workbench', command: 'build' })
  assert.equal(config.base, '/workbench/')
  assert.equal(normalizePath(config.root), normalizePath(repoRoot))
  assert.equal(normalizePath(config.build.outDir), normalizePath(join(repoRoot, 'dist', 'local-workbench')))
  assert.equal(config.build.emptyOutDir, true)
  assert.equal(normalizePath(config.build.rollupOptions.input), normalizePath(join(repoRoot, 'local.html')))
  assert.equal(normalizePath(config.publicDir), normalizePath(join(repoRoot, 'public')))

  assert.equal(config.server.host, '127.0.0.1')
  assert.notEqual(config.server.port, 8897)
  assert.notEqual(config.server.port, 8898)
  assert.equal(config.server.strictPort, false)
  assert.equal(config.server.proxy, undefined, '本地入口不能配置旧 /api、/v1、/media 代理')

  const flatPlugins = config.plugins.flat(Infinity).filter((plugin: unknown) => plugin && typeof plugin === 'object')
  const names = flatPlugins.map((plugin: { name?: string }) => plugin.name ?? '')
  assert.ok(names.includes('local-workbench-entry'), `应包含 local-workbench-entry 插件：${names.join(', ')}`)
  assert.ok(names.some((name: string) => name.includes('react')), `应包含 React 插件：${names.join(', ')}`)
  assert.ok(names.some((name: string) => name.includes('tailwindcss')), `应包含 Tailwind 插件：${names.join(', ')}`)

  const localPlugin = flatPlugins.find((plugin: { name?: string }) => plugin.name === 'local-workbench-entry')
  assert.equal(typeof localPlugin.configureServer, 'function')
  assert.equal(typeof localPlugin.writeBundle, 'function')

  const alias = config.resolve.alias
  assert.equal(normalizePath(alias['@']), normalizePath(join(repoRoot, 'src')))
  assert.equal(normalizePath(alias['@no996/ui']), normalizePath(join(repoRoot, 'packages', 'ui', 'src')))
  assert.equal(normalizePath(alias['@no996/video-editor']), normalizePath(join(repoRoot, 'packages', 'video-editor', 'src')))
  assert.equal(normalizePath(alias.tailwindcss), normalizePath(join(repoRoot, 'node_modules', 'tailwindcss')))
})

test('local.html: dedicated local entry under /workbench/ base, CSP-safe, no old app script', () => {
  const html = readFileSync(join(repoRoot, 'local.html'), 'utf8')
  assert.match(html, /<meta[^>]*name="workbench-entry"[^>]*content="local-workbench"/)
  assert.match(html, /<meta charset="UTF-8" \/>/)
  assert.match(html, /<div id="root"><\/div>/)
  assert.match(html, /<script type="module" src="\/src\/local\/main\.tsx"><\/script>/)
  assert.equal(html.includes('/src/main.tsx'), false, '不能引用旧 Web 入口')
  assert.equal(/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), false, '不能有内联脚本（CSP script-src self）')
  assert.equal(/<script[^>]*\bsrc="https?:\/\//i.test(html), false, '不能引用外部脚本')
  assert.match(html, /href="\/workbench\/brand\/logo-symbol-color\.svg"/)
})

test('local Vite dev entry rewrite middleware: /workbench routes map to local.html, assets/modules stay untouched', async () => {
  const module = await import('../../../vite.local.config.ts')
  const config = module.default({ mode: 'development', command: 'serve' })
  const flatPlugins = config.plugins.flat(Infinity).filter((plugin: unknown) => plugin && typeof plugin === 'object')
  const plugin = flatPlugins.find((item: { name?: string }) => item.name === 'local-workbench-entry')
  const middlewares: Array<(req: any, res: any, next: () => void) => void> = []
  plugin.configureServer({ middlewares: { use: (fn: (req: any, res: any, next: () => void) => void) => middlewares.push(fn) } })
  const run = (url: string, accept = 'text/html', method = 'GET') => {
    const req = { url, method, headers: { accept } }
    let nextCalled = false
    for (const middleware of middlewares) middleware(req, {}, () => { nextCalled = true })
    return { url: req.url, nextCalled }
  }
  assert.equal(run('/').url, '/workbench/local.html')
  assert.equal(run('/index.html').url, '/workbench/local.html')
  assert.equal(run('/workbench').url, '/workbench/local.html')
  assert.equal(run('/workbench/').url, '/workbench/local.html')
  assert.equal(run('/workbench/control').url, '/workbench/local.html')
  assert.equal(run('/workbench/control?tab=1').url, '/workbench/local.html?tab=1')
  assert.equal(run('/workbench/team/memory').url, '/workbench/local.html')
  assert.equal(run('/workbench/local.html').url, '/workbench/local.html')
  assert.equal(run('/workbench/src/local/main.tsx', '*/*').url, '/workbench/src/local/main.tsx')
  assert.equal(run('/workbench/@vite/client', '*/*').url, '/workbench/@vite/client')
  assert.equal(run('/workbench/assets/local-abc.js', '*/*').url, '/workbench/assets/local-abc.js')
  assert.equal(run('/workbench/brand/logo-symbol-color.svg', 'image/svg+xml').url, '/workbench/brand/logo-symbol-color.svg')
  assert.equal(run('/local/v1/status', 'application/json').url, '/local/v1/status')
  assert.equal(run('/local/v1/bootstrap', 'application/json', 'POST').url, '/local/v1/bootstrap')
  const untouched = run('/local/v1/bootstrap', 'application/json', 'POST')
  assert.equal(untouched.nextCalled, true)
})

test('localEntryPlugin: real Vite build emits index.html with /workbench/assets/* and removes local.html', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'workbench-vite-entry-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(
    join(dir, 'local.html'),
    '<!doctype html><html><head><meta charset="UTF-8" /><meta name="workbench-entry" content="local-workbench" /></head><body><div id="root"></div><script type="module" src="/entry.js"></script></body></html>',
  )
  writeFileSync(join(dir, 'entry.js'), 'const el = document.getElementById("root"); if (el) el.textContent = "local-entry-built"\n')
  const { build } = await import('vite')
  const module = await import('../../../vite.local.config.ts')
  const outDir = join(dir, 'dist')
  await build({
    configFile: false,
    root: dir,
    base: '/workbench/',
    logLevel: 'silent',
    plugins: [module.localEntryPlugin()],
    build: { outDir, emptyOutDir: true, rollupOptions: { input: join(dir, 'local.html') } },
  })
  assert.equal(existsSync(join(outDir, 'index.html')), true)
  assert.equal(existsSync(join(outDir, 'local.html')), false)
  const html = readFileSync(join(outDir, 'index.html'), 'utf8')
  assert.match(html, /<script type="module"[^>]*src="\/workbench\/assets\/[^"]+\.js"/)
  assert.match(html, /<meta name="workbench-entry" content="local-workbench"/)
  assert.equal(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i.test(html), false)
  const assets = readdirSync(join(outDir, 'assets'))
  assert.ok(assets.some((file) => file.endsWith('.js')), `assets 目录应含构建脚本：${assets.join(', ')}`)
})
