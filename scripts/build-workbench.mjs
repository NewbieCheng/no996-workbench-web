#!/usr/bin/env node
/**
 * 构建官方 DSH Web 的自有插件（品牌、记忆、知识库、业务 Host 等）。
 * 只运行项目自己 plugins/workbench-* 的构建脚本；不联网、不修改 node_modules 产物。
 *
 * plugins/workbench-views 是开发预览包（27 个离线预览资产），不在生产默认
 * 插件列表中：默认构建跳过它，需要时显式运行
 * `node scripts/build-workbench.mjs workbench-views`（或在插件目录内 npm run build）。
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { localNodePath } from './local-node.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pluginsRoot = join(repoRoot, 'plugins')
const only = process.argv.slice(2).filter((item) => !item.startsWith('-'))

const dirs = existsSync(pluginsRoot)
  ? readdirSync(pluginsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('workbench-'))
    .map((entry) => entry.name)
    .filter((name) => only.length === 0 || only.includes(name))
    .sort()
  : []

const PREVIEW_ONLY_PLUGINS = new Set(['workbench-views'])
const buildDirs = dirs.filter((name) => !PREVIEW_ONLY_PLUGINS.has(name) || only.includes(name))

if (buildDirs.length === 0) {
  if (only.length === 0) {
    console.error('未发现可构建的 plugins/workbench-* 生产插件目录。')
    process.exit(1)
  }
  console.error(only.length > 0 ? `未找到指定插件：${only.join(', ')}` : '未发现 plugins/workbench-* 插件目录。')
  process.exit(1)
}

const node = localNodePath(repoRoot)
let failed = 0
for (const name of dirs) {
  if (!buildDirs.includes(name)) {
    console.log(`[workbench:build] ${name}: 开发预览包，不参与生产默认构建；需要时显式指定 ${name}`)
    continue
  }
  const dir = join(pluginsRoot, name)
  const manifestPath = join(dir, 'package.json')
  if (!existsSync(manifestPath)) continue
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const buildScript = manifest?.scripts?.build
  if (typeof buildScript !== 'string' || buildScript.trim() === '') {
    console.log(`[workbench:build] ${name}: 无构建步骤（Host-only 或静态资源）`)
    continue
  }
  // 只接受形如 `node scripts/<file>.mjs` 的包内脚本，不执行任意 shell 串。
  const parsed = /^(?:node|node\.exe)\s+(scripts\/[A-Za-z0-9._/-]+\.mjs)(?:\s+.*)?$/.exec(buildScript.trim())
  const scriptPath = parsed ? join(dir, parsed[1]) : join(dir, 'scripts', 'build-client.mjs')
  if (!existsSync(scriptPath)) {
    console.log(`[workbench:build] ${name}: 无可执行构建脚本，跳过`)
    continue
  }
  console.log(`[workbench:build] 构建 ${name} ...`)
  const extraArgs = parsed ? buildScript.trim().split(/\s+/).slice(2) : []
  const result = spawnSync(node, [scriptPath, ...extraArgs], { cwd: dir, stdio: 'inherit', env: { ...process.env, WORKBENCH_REPO_ROOT: repoRoot } })
  if (result.status !== 0) {
    failed += 1
    console.error(`[workbench:build] ${name}: 构建失败（exit ${result.status ?? 'unknown'}）`)
  }
}
if (failed > 0) process.exit(1)
console.log('[workbench:build] 完成')
