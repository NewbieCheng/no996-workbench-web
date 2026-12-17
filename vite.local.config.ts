import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { existsSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

const rootDir = fileURLToPath(new URL('.', import.meta.url))

/** 本地工作台独立入口的公开基址：D03 只在 /workbench/* 下挂静态资源与 SPA 回落。 */
export const LOCAL_BASE = '/workbench/'
/** 与旧 Web 构建（dist/、dist/team-demo）分开的构建输出目录。 */
export const LOCAL_BUILD_OUT_DIR = 'dist/local-workbench'
/** 源码入口仍放在仓库根目录，固定为 local.html。 */
export const LOCAL_ENTRY_HTML = 'local.html'
/** D03 静态服务只认 staticDir/index.html；构建时由下面的插件重命名。 */
export const LOCAL_BUILT_HTML = 'index.html'

/**
 * 本地入口专用 Vite 插件：
 * - 构建：把 `local.html` 产物重命名为 `index.html`（脚本/样式引用均为带 base 的绝对 URL，可安全重命名），
 *   同时移除残留的 `local.html`，避免旧入口或重复入口被误服务。
 * - 开发：Vite 默认把未知路径回落到根 `index.html`（旧 Web 应用）。这里在 Vite 内部中间件之前把
 *   本地壳的 HTML 导航（`/`、`/workbench`、`/workbench/*` 无扩展名路径）改写为 `/workbench/local.html`，
 *   让 dev:local 永远只服务本地入口，同时保留 `/workbench/src/*`、`/workbench/@vite/*`、
 *   `/workbench/assets/*` 等模块与资源请求。
 */
export function localEntryPlugin(): Plugin {
  let outDir = ''
  return {
    name: 'local-workbench-entry',
    enforce: 'pre',
    configResolved(config) {
      outDir = config.build.outDir
    },
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
          next()
          return
        }
        const parsed = new URL(req.url, 'http://127.0.0.1')
        const pathname = parsed.pathname
        const accept = String(req.headers.accept ?? '')
        const wantsHtml = accept === '' || accept.includes('text/html') || accept.includes('*/*')
        const entry = `${LOCAL_BASE}${LOCAL_ENTRY_HTML}`
        let target: string | null = null
        if (
          pathname === '/'
          || pathname === '/index.html'
          || pathname === '/local.html'
          || pathname === '/workbench'
          || pathname === `${LOCAL_BASE}`
          || pathname === `${LOCAL_BASE}${LOCAL_BUILT_HTML}`
          || pathname === entry
        ) {
          target = entry
        } else if (wantsHtml && pathname.startsWith(LOCAL_BASE)) {
          const rest = pathname.slice(LOCAL_BASE.length)
          const lastSegment = rest.split('/').pop() ?? ''
          // 带扩展名或属于 Vite 内部/源码/资源路径的请求一律不改写：
          // 模块、HMR 客户端、依赖预构建、public 资源都不能落到入口 HTML。
          const internalPrefixes = ['@', 'src/', 'node_modules/', 'assets/', 'brand/', '__vite']
          const isInternal = internalPrefixes.some((prefix) => rest.startsWith(prefix))
          const hasExtension = lastSegment.includes('.')
          if (!isInternal && !hasExtension) target = entry
        }
        if (target && target !== pathname) {
          req.url = `${target}${parsed.search}`
        }
        next()
      })
    },
    writeBundle(options, bundle) {
      const dir = options.dir ?? outDir
      const keys = Object.keys(bundle)
      const entryKey = keys.find((key) => key === LOCAL_ENTRY_HTML || key.endsWith(`/${LOCAL_ENTRY_HTML}`) || key.endsWith('\\local.html'))
      if (entryKey) {
        const item = bundle[entryKey]
        const targetKey = entryKey.replace(/local\.html$/, LOCAL_BUILT_HTML)
        if (item && typeof item === 'object' && 'fileName' in item) {
          delete bundle[entryKey]
          item.fileName = targetKey
          bundle[targetKey] = item
        }
      }
      // 重新命名后 on-disk 文件由 Rollup 按新 key 写出；清理可能遗留的 local.html。
      const leftover = join(dir, LOCAL_ENTRY_HTML)
      if (existsSync(join(dir, LOCAL_BUILT_HTML)) && existsSync(leftover)) {
        rmSync(leftover, { force: true })
      }
    },
    closeBundle() {
      const built = join(outDir, LOCAL_BUILT_HTML)
      const source = join(outDir, LOCAL_ENTRY_HTML)
      if (existsSync(source) && !existsSync(built)) renameSync(source, built)
    },
  }
}

export default defineConfig(() => {
  // 本地入口不读取旧 .env 代理目标，也不把任何旧 API 转发带进本地入口。
  return {
    root: rootDir,
    base: LOCAL_BASE,
    publicDir: fileURLToPath(new URL('./public', import.meta.url)),
    plugins: [localEntryPlugin(), react(), tailwindcss()],
    worker: {
      format: 'es',
    },
    optimizeDeps: {
      include: ['mammoth', 'jszip'],
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@no996/ui': fileURLToPath(new URL('./packages/ui/src', import.meta.url)),
        '@no996/video-editor': fileURLToPath(new URL('./packages/video-editor/src', import.meta.url)),
        tailwindcss: fileURLToPath(new URL('./node_modules/tailwindcss', import.meta.url)),
      },
    },
    server: {
      // 仅回环地址；端口由 scripts/start-local.mjs --dev 传入或回落默认值，和旧 8897/8898 无关。
      host: '127.0.0.1',
      port: 5179,
      strictPort: false,
      // 本地入口不配置任何指向旧 /api、/v1、/media 的代理。
      proxy: undefined,
      watch: {
        ignored: [
          '**/dist/**',
          '**/server/**',
          '**/shared/**',
          '**/tests/**',
          '**/docs/**',
          '**/scripts/**',
          '**/.verify/**',
          '**/.*/**',
          '**/*.tmp*',
        ],
      },
    },
    build: {
      outDir: fileURLToPath(new URL(`./${LOCAL_BUILD_OUT_DIR}`, import.meta.url)),
      emptyOutDir: true,
      target: 'es2022',
      sourcemap: false,
      rollupOptions: {
        input: fileURLToPath(new URL(`./${LOCAL_ENTRY_HTML}`, import.meta.url)),
      },
    },
  }
})
