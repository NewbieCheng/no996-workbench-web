/** Static package checks that do not start DSH or touch the network. */
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(join(root, path), 'utf8')
const pkg = JSON.parse(read('package.json'))
const failures = []
const check = (ok, message) => { if (!ok) failures.push(message) }

check(pkg.name === '@no996/workbench-brand', 'unexpected package name')
check(pkg.type === 'module', 'package must be ESM')
check(pkg.main === 'src/index.js', 'main must point at src/index.js')
check(pkg.exports?.['./client'] === './lib/client.js', 'exports["./client"] must point at lib/client.js')
check(pkg.dsh?.manifestVersion === 1, 'dsh.manifestVersion must be 1')
check(pkg.dsh?.bundle?.patch === './cordis.patch.yml', 'dsh.bundle.patch must point at cordis.patch.yml')
check(pkg.dsh?.client?.platform === 'web', 'dsh.client.platform must be web')
check(typeof pkg.engines?.dsh === 'string' && pkg.engines.dsh.includes('0.3.0-rc.4'), 'engines.dsh must align with 0.3.0-rc.4')
check(existsSync(join(root, 'lib/client.js')), 'lib/client.js is missing; run npm run build')
check(existsSync(join(root, 'src/index.js')), 'src/index.js is missing')

const patch = read('cordis.patch.yml')
check(patch.includes('- insert:'), 'cordis.patch.yml must insert a row')
check(patch.includes('id: workbench-brand'), 'cordis.patch.yml missing unique row id')
check(patch.includes("name: '@no996/workbench-brand'"), 'cordis.patch.yml missing package name')

if (existsSync(join(root, 'lib/client.js'))) {
  const client = read('lib/client.js')
  check(client.startsWith('window.__ModuleLoader__.load('), 'client is missing ModuleLoader wrapper')
  check(client.includes('id: "@no996/workbench-brand"'), 'client wrapper id mismatch')
  check(client.includes('data-no996-brand'), 'client must inject style tagged data-no996-brand')
  check(client.includes('data-no996-brand-root'), 'client must render scoped root marker')
  check(client.includes('require("react")'), 'react must stay external/shared')
  check(client.includes('require("react/jsx-runtime")'), 'jsx-runtime must stay external/shared')
  // The brand client may call the existing same-origin official /api and
  // business /local/v1 endpoints. It must never call an absolute external URL,
  // open a second transport, or bypass official Host authentication.
  check(!/fetch\(\s*[`"'](?:https?:)?\/\//.test(client), 'client must not call an absolute/cross-origin fetch')
  const ownSourceFiles = []
  const walkOwn = (dir) => {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`
      if (entry.isDirectory()) walkOwn(rel)
      else if (/\.(?:ts|tsx|js|jsx|mjs)$/.test(entry.name)) ownSourceFiles.push(rel)
    }
  }
  walkOwn('src/client')
  const ownSource = ownSourceFiles.map((file) => readFileSync(join(root, file), 'utf8')).join('\n')
  check(!/new\s+(?:WebSocket|EventSource)\s*\(/.test(ownSource), 'own client source must not open a WebSocket or EventSource')
  check(!ownSource.includes('XMLHttpRequest'), 'own client source must not call XMLHttpRequest')
  check(!/fetch\(\s*[`"'](?:https?:)?\/\//.test(ownSource), 'own client source must not call an absolute/cross-origin fetch')
  check(!/name:\s*[`"']root[`"']/.test(client), 'client must not replace the root slot')
}

if (failures.length > 0) {
  process.stderr.write(`workbench-brand package check failed:\n- ${failures.join('\n- ')}\n`)
  process.exit(1)
}
process.stdout.write('workbench-brand package check passed\n')
