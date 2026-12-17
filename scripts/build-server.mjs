import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { localNodePath } from './local-node.mjs'

const result = spawnSync(
  localNodePath(),
  [join('node_modules', 'typescript', 'bin', 'tsc'), '-p', 'tsconfig.local.json'],
  { stdio: 'inherit', env: process.env },
)
process.exit(result.status ?? 1)
