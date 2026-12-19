#!/usr/bin/env node
/**
 * Deliverable packager for the two independently installable DSH
 * plugins: no996-workbench-memory and no996-workbench-knowledge.
 *
 * - rebuilds both Host + Client halves with each package's own build script;
 * - stages only the runtime/distribution files into dist/<phase>/unpacked/<pkg>;
 * - creates one .tgz per package and a SHA256SUMS.txt manifest.
 *
 * Nothing here touches a DSH profile, the user's data root or the network.
 * dist/ is a local deliverable directory and is intentionally not committed.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { localNodePath } from './local-node.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const phaseArg = process.argv.find((arg) => arg.startsWith('--phase='))
const phase = phaseArg ? phaseArg.slice('--phase='.length) : 'phase2'
if (!/^[a-z0-9-]+$/i.test(phase)) throw new Error(`invalid --phase value: ${phase}`)
const outRoot = join(repoRoot, 'dist', phase)
const unpackedRoot = join(outRoot, 'unpacked')
const node = localNodePath(repoRoot)
const skipBuild = process.argv.includes('--skip-build')

const packages = [
  { name: 'no996-workbench-memory', dir: 'plugins/workbench-memory' },
  { name: 'no996-workbench-knowledge', dir: 'plugins/workbench-knowledge' },
]

const stagedEntries = ['package.json', 'cordis.patch.yml', 'README.md', 'icon.svg', 'lib/host.js', 'lib/client.js', 'locale', 'src', 'scripts/build.mjs']

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function walk(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(path))
    else if (entry.isFile()) out.push(path)
  }
  return out
}

function fail(message) {
  console.error(`[package-plugins] ${message}`)
  process.exit(1)
}

rmSync(outRoot, { recursive: true, force: true })
mkdirSync(unpackedRoot, { recursive: true })
const sumLines = []

for (const pkg of packages) {
  const srcDir = join(repoRoot, pkg.dir)
  const manifest = JSON.parse(readFileSync(join(srcDir, 'package.json'), 'utf8'))
  if (manifest.name !== pkg.name) fail(`${pkg.dir} manifest name mismatch: ${String(manifest.name)}`)

  if (!skipBuild) {
    const build = spawnSync(node, [join(srcDir, 'scripts', 'build.mjs')], { cwd: repoRoot, stdio: 'inherit', env: process.env })
    if (build.status !== 0) fail(`build failed for ${pkg.name} (exit ${String(build.status)})`)
  }

  const stage = join(unpackedRoot, pkg.name)
  mkdirSync(stage, { recursive: true })
  for (const entry of stagedEntries) {
    const from = join(srcDir, entry)
    if (!existsSync(from)) fail(`${pkg.name}: required entry missing: ${entry}`)
    cpSync(from, join(stage, entry), { recursive: true })
  }

  const files = walk(stage).sort()
  // Guard: never ship absolute workspace paths or obvious local credentials.
  for (const file of files) {
    const rel = relative(stage, file).replace(/\\/g, '/')
    const text = readFileSync(file, 'utf8')
    if (/F:[\\/]Dev[\\/]Desktop-Projects[\\/]/i.test(text) || /C:[\\/]Users[\\/]Administrator/i.test(text)) {
      fail(`${pkg.name}: local absolute path leaked in ${rel}`)
    }
    if (rel.endsWith('.map')) fail(`${pkg.name}: source map must not ship: ${rel}`)
  }
  if (!existsSync(join(stage, 'lib', 'host.js')) || statSync(join(stage, 'lib', 'host.js')).size === 0) fail(`${pkg.name}: lib/host.js missing`)
  if (!existsSync(join(stage, 'lib', 'client.js')) || statSync(join(stage, 'lib', 'client.js')).size === 0) fail(`${pkg.name}: lib/client.js missing`)

  const archive = join(outRoot, `${pkg.name}-${manifest.version}.tgz`)
  // Windows ships bsdtar; MSYS/GNU tar is also accepted through PATH.
  const tar = spawnSync('tar', ['-czf', archive, '-C', unpackedRoot, pkg.name], { cwd: repoRoot, encoding: 'utf8' })
  if (tar.status !== 0 || !existsSync(archive)) fail(`tar failed for ${pkg.name}: ${tar.error?.message ?? tar.stderr ?? ''}`)

  sumLines.push(`${sha256(archive)}  ${pkg.name}-${manifest.version}.tgz`)
  for (const entry of ['package.json', 'lib/host.js', 'lib/client.js', 'cordis.patch.yml', 'icon.svg', 'locale/zh.json', 'locale/en.json']) {
    sumLines.push(`${sha256(join(stage, entry))}  unpacked/${pkg.name}/${entry}`)
  }
  console.log(`[package-plugins] ${pkg.name}@${manifest.version}: ${files.length} files -> ${relative(repoRoot, archive)}`)
}

writeFileSync(join(outRoot, 'SHA256SUMS.txt'), `${sumLines.join('\n')}\n`, 'utf8')
console.log(`[package-plugins] wrote ${relative(repoRoot, join(outRoot, 'SHA256SUMS.txt'))}`)
