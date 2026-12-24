import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { localNodePath } from './local-node.mjs'

function collect(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name)
      if (entry.isDirectory()) return collect(path)
      return /\.test\.(?:ts|mjs)$/.test(entry.name) ? [path] : []
    })
  } catch (error) {
    if (error?.code === 'ENOENT') return []
    throw error
  }
}

const tests = collect(join(process.cwd(), 'tests', 'local'))
if (tests.length === 0) {
  console.error('没有找到本地测试')
  process.exit(1)
}
const args = ['--experimental-strip-types', '--test', ...tests]
const result = spawnSync(localNodePath(), args, { stdio: 'inherit', env: process.env })
process.exit(result.status ?? 1)
