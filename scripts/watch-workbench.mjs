#!/usr/bin/env node
/**
 * 开发期 Client 热重载 watcher。
 *
 * 监听 plugins/workbench- 各插件 src/client 下的源码变化，自动重建各自的 lib/client.js。
 * 官方 @deepseek-ai/dsh-client-hmr 每 500ms stat 一次 client bundle，并通过
 * pluginEvents/follow 向已打开的浏览器推送 rebuilt 帧，由官方模块系统原地替换插件，
 * 因此改「内容创作」任意页面后无需重启 Host、也无需手动刷新浏览器。
 *
 * 用法：
 *   node scripts/watch-workbench.mjs                 独立监听（Host 已在运行）
 *   node scripts/start-workbench.mjs --watch         启动工作台并同时监听（默认开启）
 */
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync, watch } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { localNodePath } from './local-node.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const WATCH_EXTENSIONS = /\.(?:tsx?|jsx?|css|json|svg|webp|png)$/i
const DEBOUNCE_MS = 180
const POLL_MS = 1000

function walkFiles(dir, files = []) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return files
  }
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walkFiles(full, files)
    else if (entry.isFile() && WATCH_EXTENSIONS.test(entry.name)) files.push(full)
  }
  return files
}

function fingerprint(dir) {
  const parts = []
  for (const file of walkFiles(dir)) {
    try {
      const stat = statSync(file)
      parts.push(`${file}:${stat.mtimeMs}:${stat.size}`)
    } catch { /* 文件正在保存，下一轮再比较 */ }
  }
  return parts.join('\n')
}

function discoverTargets() {
  const pluginsDir = join(repoRoot, 'plugins')
  if (!existsSync(pluginsDir)) return []
  const node = localNodePath(repoRoot)
  const targets = []
  for (const entry of readdirSync(pluginsDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('workbench-')) continue
    const dir = join(pluginsDir, entry.name)
    const clientDir = join(dir, 'src', 'client')
    const manifestPath = join(dir, 'package.json')
    if (!existsSync(join(clientDir, 'index.tsx')) || !existsSync(manifestPath)) continue
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    let args = null
    if (existsSync(join(dir, 'scripts', 'build-client.mjs'))) args = ['scripts/build-client.mjs']
    else if (existsSync(join(dir, 'scripts', 'build.mjs')) && typeof manifest?.scripts?.['build:client'] === 'string'
      && manifest.scripts['build:client'].includes('--client-only')) args = ['scripts/build.mjs', '--client-only']
    if (!args) continue
    targets.push({
      id: entry.name,
      dir,
      clientDir,
      node,
      args,
      baseline: fingerprint(clientDir),
      busy: false,
      queued: false,
      timer: undefined,
      child: undefined,
    })
  }
  return targets
}

function runBuild(target, log) {
  if (target.busy) {
    target.queued = true
    return
  }
  target.busy = true
  log(`[workbench:watch] ${target.id} 源码变化，重建 lib/client.js ...`)
  const child = spawn(target.node, target.args, {
    cwd: target.dir,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, WORKBENCH_INSPECTOR: process.env.WORKBENCH_INSPECTOR ?? '1' },
  })
  target.child = child
  let stderr = ''
  child.stdout.on('data', (chunk) => { stderr += String(chunk) })
  child.stderr.on('data', (chunk) => { stderr += String(chunk) })
  child.on('error', (error) => {
    log(`[workbench:watch] ${target.id} 启动构建失败：${error.message}`, true)
    target.busy = false
    target.child = undefined
    if (target.queued) { target.queued = false; schedule(target, log) }
  })
  child.on('close', (code) => {
    target.busy = false
    target.child = undefined
    if (code !== 0) {
      log(`[workbench:watch] ${target.id} 构建失败（exit ${code}）：${stderr.trim().slice(-600)}`, true)
    } else {
      log(`[workbench:watch] ${target.id} 已重建，官方 HMR 将自动替换浏览器插件（无需重启/刷新）`)
    }
    if (target.queued) { target.queued = false; schedule(target, log) }
  })
}

function schedule(target, log) {
  if (target.timer) clearTimeout(target.timer)
  target.timer = setTimeout(() => {
    target.timer = undefined
    runBuild(target, log)
  }, DEBOUNCE_MS)
}

function isRelevant(file) {
  return WATCH_EXTENSIONS.test(file) && !/(?:^|[\\/])node_modules(?:[\\/]|$)/.test(file)
}

/**
 * Start watching all workbench client plugins.
 * @param {{ log?: (message: string, isError?: boolean) => void, pollMs?: number }} [options]
 * @returns {() => void} disposer
 */
export function startWorkbenchWatch(options = {}) {
  const log = options.log ?? ((message, isError) => {
    if (isError) console.error(message)
    else console.log(message)
  })
  const targets = discoverTargets()
  const watchers = []
  for (const target of targets) {
    try {
      const watcher = watch(target.clientDir, { recursive: true }, (_event, filename) => {
        if (filename && !isRelevant(String(filename))) return
        const current = fingerprint(target.clientDir)
        if (current === target.baseline) return
        target.baseline = current
        schedule(target, log)
      })
      watcher.on('error', () => { /* 轮询兜底继续工作 */ })
      watchers.push(watcher)
    } catch { /* 某些挂载不支持递归 watch，交给轮询兜底 */ }
  }
  const pollTimer = setInterval(() => {
    for (const target of targets) {
      const current = fingerprint(target.clientDir)
      if (current === target.baseline) continue
      target.baseline = current
      schedule(target, log)
    }
  }, options.pollMs ?? POLL_MS)
  pollTimer.unref?.()
  log(`[workbench:watch] 已开启 Client 热更新监听：${targets.map((t) => t.id).join(', ') || '无'}（保存 src/client 即自动重建，官方 HMR 原地替换）`)
  let closed = false
  return () => {
    if (closed) return
    closed = true
    clearInterval(pollTimer)
    for (const watcher of watchers) {
      try { watcher.close() } catch { /* already closed */ }
    }
    for (const target of targets) {
      if (target.timer) clearTimeout(target.timer)
      try { target.child?.kill() } catch { /* already exited */ }
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  const stop = startWorkbenchWatch()
  const shutdown = () => { stop(); process.exit(0) }
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
  await new Promise(() => {})
}
