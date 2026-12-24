#!/usr/bin/env node
/**
 * 把全部自有插件（以及可选的第三方插件包）打成一个交付 .tgz。
 *
 * - 先用 plugins/workbench-* 各自的构建脚本重建 Host + Client 产物；
 * - 按每个包的 package.json `files` 列表收集运行时文件（package.json 始终包含）；
 * - 每个插件打成标准 npm 风格 tarball（根目录为 package/，可直接本地安装）；
 * - `--include=<目录|已发布 tgz>` 收录第三方插件（目录按原样复制，排除 node_modules）；
 * - 最后把全部插件 tgz、README.md 和 SHA256SUMS.txt 装进一个外层 .tgz。
 *
 * 不触碰任何 DSH profile、用户数据目录或网络。dist/ 是本地交付目录，不入库。
 *
 * 用法：
 *   node scripts/package-plugins-all.mjs
 *   node scripts/package-plugins-all.mjs --include=<插件目录> --include=<插件.tgz>
 *   node scripts/package-plugins-all.mjs --only=workbench-memory,workbench-knowledge --no-bundle
 *   node scripts/package-plugins-all.mjs --skip-build --out=dist/plugins-all
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { localNodePath } from './local-node.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const includeArgs = args.filter((arg) => arg.startsWith('--include=')).map((arg) => arg.slice('--include='.length))
const skipBuild = args.includes('--skip-build')
// --no-bundle：不生成外层大包，只留下装好各插件 .tgz 的交付文件夹。
const noBundle = args.includes('--no-bundle')
const onlyArg = args.find((arg) => arg.startsWith('--only='))
const only = onlyArg ? onlyArg.slice('--only='.length).split(',').map((item) => item.trim()).filter(Boolean) : null
const outArg = args.find((arg) => arg.startsWith('--out='))
const outRoot = resolve(repoRoot, outArg ? outArg.slice('--out='.length) : join('dist', 'plugins-all'))

const now = new Date()
const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
const bundleName = `no996-workbench-plugins-${stamp}`
const stageRoot = join(outRoot, 'stage')
const bundleRoot = noBundle ? outRoot : join(stageRoot, bundleName)
const packagesOut = join(bundleRoot, 'packages')
const workRoot = join(outRoot, '.work')

// 交付顺序：界面外壳 → 业务 Host → 独立插件 → 开发预览。workbench-views 是
// 开发预览包，默认不参与生产构建，这里显式列出以便「全部」都可打包。
const localPlugins = [
  { dir: 'plugins/workbench-brand', label: '品牌与平面指挥首页' },
  { dir: 'plugins/workbench-sidebar', label: '侧栏容器' },
  { dir: 'plugins/workbench-business', label: '业务域 Host 服务' },
  { dir: 'plugins/workbench-team-presets', label: '团队预设' },
  { dir: 'plugins/workbench-knowledge', label: '知识库' },
  { dir: 'plugins/workbench-memory', label: '记忆' },
  { dir: 'plugins/workbench-views', label: '离线预览（开发用）' },
].filter((plugin) => !only || only.includes(plugin.dir.split('/').pop()))

function fail(message) {
  console.error(`[package-plugins-all] ${message}`)
  process.exit(1)
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function safeName(name) {
  return name.replace(/^@/, '').replace(/\//g, '-')
}

function walkFiles(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(path))
    else if (entry.isFile()) out.push(path)
  }
  return out
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function tarArchive(archive, cwd, entry) {
  // Windows 自带 bsdtar；macOS / Linux 的 tar 同样接受 -C。
  const result = spawnSync('tar', ['-czf', archive, '-C', cwd, entry], { encoding: 'utf8' })
  if (result.status !== 0 || !existsSync(archive)) {
    fail(`tar 打包失败：${archive}\n${result.error?.message ?? result.stderr ?? ''}`)
  }
}

function readTgzManifest(archive) {
  const result = spawnSync('tar', ['-xOf', archive, 'package/package.json'], { encoding: 'utf8' })
  if (result.status !== 0 || !result.stdout) fail(`无法读取 tgz 内的 package.json：${archive}`)
  return JSON.parse(result.stdout)
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const leakPatterns = [
  [repoRoot, '仓库绝对路径'],
  [homedir(), '用户主目录绝对路径'],
].map(([path, what]) => [
  new RegExp(escapeRegExp(path).replace(/[\\/]/g, '[\\\\/]'), 'i'),
  what,
])

function assertClean(packageRoot, label) {
  for (const file of walkFiles(packageRoot)) {
    const rel = relative(packageRoot, file).split(sep).join('/')
    if (rel.endsWith('.map')) fail(`${label}: 不允许打包 source map：${rel}`)
    if (/(^|\/)(node_modules|\.git|\.cache)(\/|$)/.test(rel)) fail(`${label}: 不允许打包 ${rel}`)
    if (/(^|\/)\.env(\.|$)/.test(rel) || /\.(pem|key|p12)$/i.test(rel)) fail(`${label}: 疑似凭据文件：${rel}`)
    const buffer = readFileSync(file)
    if (buffer.includes(0)) continue // 二进制文件不做文本泄漏扫描
    const text = buffer.toString('utf8')
    for (const [pattern, what] of leakPatterns) {
      if (pattern.test(text)) fail(`${label}: ${what}泄漏在 ${rel}`)
    }
  }
}

function packageEntries(manifest) {
  const files = Array.isArray(manifest.files) && manifest.files.length > 0
    ? manifest.files.filter((entry) => !entry.startsWith('!'))
    : null
  if (!files) return null // null = 整目录复制（外部包）
  return [...new Set(['package.json', ...files])]
}

function stagePackage(srcDir, destDir, entries, label) {
  mkdirSync(destDir, { recursive: true })
  if (entries === null) {
    for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
      if (['node_modules', '.git', '.cache'].includes(entry.name)) continue
      cpSync(join(srcDir, entry.name), join(destDir, entry.name), { recursive: true })
    }
    return
  }
  for (const entry of entries) {
    const from = join(srcDir, entry)
    if (!existsSync(from)) fail(`${label}: 缺少必需条目 ${entry}`)
    cpSync(from, join(destDir, entry), { recursive: true })
  }
}

function stripSourceMaps(dir) {
  for (const file of walkFiles(dir)) {
    if (file.endsWith('.map')) rmSync(file, { force: true })
  }
}

function packOne(manifest, sourceDir, kind, label, extra = {}, copyAll = false) {
  const workDir = join(workRoot, safeName(manifest.name))
  rmSync(workDir, { recursive: true, force: true })
  const packageDir = join(workDir, 'package')
  stagePackage(sourceDir, packageDir, copyAll ? null : packageEntries(manifest), manifest.name)
  stripSourceMaps(packageDir)
  assertClean(packageDir, manifest.name)

  const fileName = `${safeName(manifest.name)}-${manifest.version}.tgz`
  const archive = join(packagesOut, fileName)
  tarArchive(archive, workDir, 'package')
  const record = {
    name: manifest.name,
    version: manifest.version,
    kind,
    label,
    requirement: manifest?.engines?.dsh ?? '未声明',
    description: manifest.description ?? '',
    file: fileName,
    bytes: statSync(archive).size,
    ...extra,
  }
  console.log(`[package-plugins-all] ${manifest.name}@${manifest.version}: ${record.bytes} bytes -> packages/${fileName}`)
  return record
}

// ---------------------------------------------------------------------------

rmSync(outRoot, { recursive: true, force: true })
mkdirSync(packagesOut, { recursive: true })
mkdirSync(workRoot, { recursive: true })

if (!skipBuild && localPlugins.length > 0) {
  const node = localNodePath(repoRoot)
  const names = localPlugins.map((plugin) => plugin.dir.split('/').pop())
  console.log(`[package-plugins-all] 构建 ${names.join(', ')} ...`)
  const build = spawnSync(node, [join(repoRoot, 'scripts', 'build-workbench.mjs'), ...names], {
    cwd: repoRoot,
    stdio: 'inherit',
    env: { ...process.env, WORKBENCH_INSPECTOR: '0' },
  })
  if (build.status !== 0) fail(`自有插件构建失败（exit ${String(build.status)}）`)
}

const records = []
for (const plugin of localPlugins) {
  const srcDir = join(repoRoot, plugin.dir)
  const manifest = readJson(join(srcDir, 'package.json'))
  records.push(packOne(manifest, srcDir, '自有插件', plugin.label))
}

for (const spec of includeArgs) {
  const source = resolve(spec)
  if (!existsSync(source)) fail(`--include 目标不存在：${spec}`)
  if (statSync(source).isDirectory()) {
    const manifest = readJson(join(source, 'package.json'))
    // 第三方目录是已发布的安装产物，整目录原样收录（排除 node_modules），
    // 不解析其 files 里的 glob。
    records.push(packOne(manifest, source, '第三方插件', '第三方（原样收录）', {}, true))
  } else if (/\.t?gz$/i.test(source)) {
    const manifest = readTgzManifest(source)
    const fileName = `${safeName(manifest.name)}-${manifest.version}.tgz`
    const archive = join(packagesOut, fileName)
    cpSync(source, archive)
    records.push({
      name: manifest.name,
      version: manifest.version,
      kind: '第三方插件',
      label: '第三方（官方 tgz 原样收录）',
      requirement: manifest?.engines?.dsh ?? '未声明',
      description: manifest.description ?? '',
      file: fileName,
      bytes: statSync(archive).size,
    })
    console.log(`[package-plugins-all] ${manifest.name}@${manifest.version}: ${statSync(archive).size} bytes -> packages/${fileName}（原样复制）`)
  } else {
    fail(`--include 只接受插件目录或 .tgz：${spec}`)
  }
}

const dshVersion = readJson(join(repoRoot, 'package.json'))?.dependencies?.['@deepseek-ai/dsh'] ?? '未知'
const table = [
  '| 插件包 | 版本 | 类型 | engines.dsh | 说明 |',
  '|---|---|---|---|---|',
  ...records.map((r) => `| \`${r.name}\` | ${r.version} | ${r.kind} | \`${r.requirement}\` | ${r.label}${r.description ? `：${r.description.replace(/\|/g, '\\|')}` : ''} |`),
].join('\n')

const viewsNote = records.some((record) => record.name === '@no996/workbench-views')
  ? '- `@no996/workbench-views` 是开发预览包，不属于生产默认插件集，接收方如无预览需求可不安装。\n'
  : ''

const readme = `# 不加班 AI 工作台 · 插件交付包

- 生成时间：${now.toISOString().slice(0, 10)}
- 生成环境：不加班工作台 Web 仓库，依赖 DSH \`${dshVersion}\`
- 包内共 ${records.length} 个插件包，每个都是标准 npm tarball（根目录 \`package/\`）。

## 内容

${table}

## ${noBundle ? '使用' : '安装'}

${noBundle
  ? '1. 这个文件夹就是交付内容：`packages/` 下的每个 `.tgz` 都是独立插件包，可以单独发送、单独安装。'
  : `1. 解压外层包：\`tar -xzf ${bundleName}.tgz\`（macOS 自带 bsdtar 即可）。`}
2. 在 DSH 插件管理里以本地包安装，安装规格写 \`file:<tgz 的绝对路径>\`（与平台预装插件的 \`file:\` 来源一致）。
3. 安装前校验：\`sha256sum -c SHA256SUMS.txt\`（macOS 可用 \`shasum -a 256 -c SHA256SUMS.txt\`）。

## 说明

- 插件是纯 JS/资源包，Windows、macOS、Linux 通用；\`dsh-codex-subscription\` 内含 macOS 辅助脚本，\`@newbiecheng/dsh-no996-editor\` 内含视频处理依赖，体积较大。
- 两个第三方包按其发布内容原样收录，版权与许可见各自包内的 LICENSE。
- 若在更新后的 DSH 上加载失败：先对照上表的 \`engines.dsh\` 与当前 DSH 版本。版本不在范围内时 DSH 会拒绝加载（启动日志形如 \`disabling profile plugin ...\`），需要放宽声明或升级插件，而不是重装。
${viewsNote}`
writeFileSync(join(bundleRoot, 'README.md'), readme, 'utf8')

const sumLines = records
  .slice()
  .sort((a, b) => a.file.localeCompare(b.file))
  .map((r) => `${sha256(join(packagesOut, r.file))}  packages/${r.file}`)
writeFileSync(join(bundleRoot, 'SHA256SUMS.txt'), `${sumLines.join('\n')}\n`, 'utf8')

rmSync(workRoot, { recursive: true, force: true })
if (noBundle) {
  console.log(`[package-plugins-all] 完成：${relative(repoRoot, bundleRoot)}/（${records.length} 个独立插件包，未生成外层大包）`)
} else {
  const bundleArchive = join(outRoot, `${bundleName}.tgz`)
  tarArchive(bundleArchive, stageRoot, bundleName)
  console.log(`[package-plugins-all] 完成：${relative(repoRoot, bundleArchive)}（${records.length} 个插件包，${statSync(bundleArchive).size} bytes）`)
}
