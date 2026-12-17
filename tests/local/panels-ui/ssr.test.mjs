import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, unlinkSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { build } from 'esbuild'

const root = fileURLToPath(new URL('../../..', import.meta.url))

async function loadBundle() {
  const uiRoot = join(root, 'packages', 'ui', 'src')
  const entry = [
    "import { renderToStaticMarkup } from 'react-dom/server'",
    "import { createElement } from 'react'",
    "import PanelsPage from './src/features/panels/PanelsPage.tsx'",
    "import { LocalAssistantProvider } from './src/features/ai-assistant/LocalAssistantProvider.tsx'",
    "import { LocalWorkbenchClient } from './src/services/local-workbench/client.ts'",
    "import { LocalAssistantStore } from './src/services/local-workbench/store.ts'",
    'export { renderToStaticMarkup, createElement, PanelsPage, LocalAssistantProvider, LocalWorkbenchClient, LocalAssistantStore }',
  ].join('\n')
  const aliasPlugin = {
    name: 'no996-ui-alias',
    setup(buildApi) {
      buildApi.onResolve({ filter: /^@no996\/ui\/(.+)$/ }, (args) => {
        const name = args.path.slice('@no996/ui/'.length)
        for (const candidate of [join(uiRoot, `${name}.tsx`), join(uiRoot, `${name}.ts`), join(uiRoot, name)]) {
          if (existsSync(candidate)) return { path: candidate }
        }
        return null
      })
    },
  }
  const result = await build({
    stdin: { contents: entry, resolveDir: root, loader: 'tsx', sourcefile: 'panels-render-entry.tsx' },
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    jsx: 'automatic',
    write: false,
    outfile: 'panels-render-smoke.mjs',
    loader: { '.css': 'empty' },
    plugins: [aliasPlugin],
    external: [
      'react',
      'react-dom',
      'react-dom/server',
      'react/jsx-runtime',
      'lucide-react',
      '@base-ui/react',
      '@base-ui/react/*',
      'class-variance-authority',
      'clsx',
      'tailwind-merge',
      'zod',
    ],
    logLevel: 'silent',
  })
  const outfile = join(root, 'tests', 'local', 'panels-ui', `.panels-render-smoke-${process.pid}.mjs`)
  writeFileSync(outfile, result.outputFiles[0].text, 'utf8')
  try {
    return { mod: await import(pathToFileURL(outfile).href), outfile }
  } catch (error) {
    try {
      unlinkSync(outfile)
    } catch {}
    throw error
  }
}

test('PanelsPage 轻量 React SSR：Provider 内可渲染真实空/加载态，不输出样例数据', async () => {
  const { mod, outfile } = await loadBundle()
  try {
    const store = new mod.LocalAssistantStore(new mod.LocalWorkbenchClient())
    const html = mod.renderToStaticMarkup(
      mod.createElement(
        mod.LocalAssistantProvider,
        { store },
        mod.createElement(mod.PanelsPage, {
          initialPageId: 'titles',
          onOpenAssistant: () => {},
        }),
      ),
    )
    assert.ok(html.includes('panels-page'))
    assert.ok(html.includes('aria-label="我的面板"'))
    assert.ok(html.includes('我的面板'))
    assert.ok(html.includes('本机存储'))
    assert.ok(html.includes('不调用模型'))
    assert.ok(html.includes('正在读取我的面板'))
    assert.ok(html.includes('role="status"') || html.includes('aria-live="polite"'))
    assert.equal(html.includes('sample'), false)
    assert.equal(html.includes('<script'), false)

    const emptyHtml = mod.renderToStaticMarkup(
      mod.createElement(
        mod.LocalAssistantProvider,
        { store },
        mod.createElement(mod.PanelsPage),
      ),
    )
    assert.ok(emptyHtml.includes('panels-page'))
    assert.ok(emptyHtml.includes('正在读取我的面板'))
  } finally {
    try {
      unlinkSync(outfile)
    } catch {}
  }
})
