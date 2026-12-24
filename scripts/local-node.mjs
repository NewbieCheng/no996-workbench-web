import { existsSync } from 'node:fs'
import { join } from 'node:path'

export function localNodePath(root = process.cwd()) {
  const candidates = [
    join(root, 'node_modules', 'node', 'bin', 'node.exe'),
    join(root, 'node_modules', 'node', 'bin', 'node'),
  ]
  const found = candidates.find((candidate) => existsSync(candidate))
  if (!found) throw new Error('找不到项目内 Node。请先运行 npm install。')
  return found
}

export function isSupportedNode(version = process.versions.node) {
  const [major, minor, patch] = version.split('.').map(Number)
  return (major === 24 && (minor > 22 || (minor === 22 && patch >= 3)))
    || (major === 26 && (minor > 13 || (minor === 13 && patch >= 1)))
    || major > 26
}
