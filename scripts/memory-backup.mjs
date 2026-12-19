#!/usr/bin/env node
/**
 * Offline No996 Memory backup / verify / preview / restore CLI (M08).
 * Stop the workbench before --create, --preview or --restore so the files on
 * disk are a consistent snapshot. Never copies DSH profiles or credentials.
 */
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import {
  createBackup,
  previewRestore,
  restoreBackup,
  verifyBackup,
} from '../server/memory-engine/backup.ts'

function argv() {
  const args = process.argv.slice(2)
  const flags = {}
  for (let i = 0; i < args.length; i += 1) {
    const key = args[i]
    if (!key.startsWith('--')) continue
    const name = key.slice(2)
    const next = args[i + 1]
    if (next !== undefined && !next.startsWith('--')) {
      flags[name] = next
      i += 1
    } else flags[name] = true
  }
  return flags
}

function defaultRoot() {
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
    return join(process.env.LOCALAPPDATA, 'No996Workbench', 'spaces', 'space-main', 'workbench')
  }
  const home = process.env.HOME || process.env.USERPROFILE || ''
  return join(home, '.no996-workbench', 'spaces', 'space-main', 'workbench')
}

function ensureStopped(root) {
  // `root` is a space workbench root (<dataRoot>/spaces/<id>/workbench) by default.
  // Also refuse when any space under its data root still holds an official Host lock.
  const dataRoot = resolve(dirname(root), '..', '..')
  const locks = [join(root, '.runtime.lock'), join(dirname(root), '.runtime.lock')]
  const spacesDir = join(dataRoot, 'spaces')
  if (existsSync(spacesDir)) {
    for (const entry of readdirSync(spacesDir, { withFileTypes: true })) {
      if (entry.isDirectory()) locks.push(join(spacesDir, entry.name, '.runtime.lock'))
    }
  }
  if (locks.some((lock) => existsSync(lock))) {
    throw new Error('WORKBENCH_RUNNING')
  }
}

const flags = argv()
const root = resolve(typeof flags.root === 'string' ? flags.root : defaultRoot())
const usage = [
  '用法（请先停止工作台）：',
  '  --create --to <备份目录> [--root <数据目录>]',
  '  --verify <备份目录>',
  '  --preview <备份目录> [--root <目标数据目录>] [--force]',
  '  --restore <备份目录> --root <目标数据目录> --confirm [--force]',
  '默认数据目录为当前用户默认空间的工作台数据根；多空间请用 --root <数据根>/spaces/<空间>/workbench，先停止工作台；--restore 到新目录即导入。',
].join('\n')

try {
  if (flags.help || (!flags.create && !flags.verify && !flags.preview && !flags.restore)) {
    console.log(usage)
    process.exitCode = flags.help ? 0 : 2
  } else if (flags.create) {
    if (typeof flags.to !== 'string') throw new Error('MISSING_TARGET_BACKUP_DIR')
    ensureStopped(root)
    const manifest = await createBackup(root, flags.to)
    console.log(JSON.stringify({ ok: true, action: 'create', targetDir: resolve(flags.to), summary: manifest.summary, files: manifest.files.length }, null, 2))
  } else if (flags.verify) {
    if (typeof flags.verify !== 'string') throw new Error('MISSING_BACKUP_DIR')
    const result = await verifyBackup(flags.verify)
    console.log(JSON.stringify({ ok: result.ok, errors: result.errors, summary: result.manifest?.summary ?? null }, null, 2))
    if (!result.ok) process.exitCode = 1
  } else if (flags.preview) {
    if (typeof flags.preview !== 'string') throw new Error('MISSING_BACKUP_DIR')
    ensureStopped(root)
    const result = await previewRestore(flags.preview, root, { force: flags.force === true })
    console.log(JSON.stringify(result, null, 2))
    if (!result.ok) process.exitCode = 1
  } else if (flags.restore) {
    if (typeof flags.restore !== 'string' || flags.confirm !== true) throw new Error('RESTORE_REQUIRES_CONFIRM_AND_BACKUP_DIR')
    ensureStopped(root)
    const result = await restoreBackup(flags.restore, root, { confirm: true, force: flags.force === true })
    console.log(JSON.stringify({ ok: true, action: 'restore', targetRoot: root, restoredFiles: result.restoredFiles, safetyBackupDir: result.safetyBackupDir, summary: result.summary }, null, 2))
  }
} catch (error) {
  const code = error instanceof Error ? error.message : String(error)
  console.error(JSON.stringify({ ok: false, error: code }, null, 2))
  if (code === 'WORKBENCH_RUNNING') console.error('请先关闭正在运行的工作台，再重试；本工具不会在运行中替换数据。')
  process.exitCode = 1
}
