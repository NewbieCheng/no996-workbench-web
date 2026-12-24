import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createProject } from '../../../scripts/architecture/lib/core.mjs'
import { evaluateGlobalReuse } from '../../../scripts/architecture/lib/global-reuse.mjs'

function write(root, rel, text) {
  const abs = path.join(root, rel)
  fs.mkdirSync(path.dirname(abs), { recursive: true })
  fs.writeFileSync(abs, text, 'utf8')
}

test('global reuse guard catches raw controls in unowned production UI and honors panel ownership + protected allowlist', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'no996-global-reuse-'))
  try {
    write(root, 'plugins/demo/src/client/Unowned.tsx', 'export function Unowned() { return <button>bad</button> }\n')
    write(root, 'plugins/demo/src/client/covered/Covered.tsx', 'export function Covered() { return <button>covered</button> }\n')
    write(root, 'plugins/demo/src/client/Unowned.test.tsx', 'export function UnownedTest() { return <button>test</button> }\n')
    write(root, 'plugins/demo/src/server/ignored.ts', 'export const x = 1\n')
    write(root, 'plugins/workbench-sidebar/src/client/Allowed.tsx', 'export function Allowed() { return <button>protected</button> }\n')
    const project = createProject(root)
    const registry = { approvedAdapters: [], panels: [{ id: 'demo', roots: ['plugins/demo/src/client/covered'] }] }
    const first = evaluateGlobalReuse(project, registry, null)
    assert.equal(first.ok, false)
    assert.equal(first.candidateFiles, 3)
    assert.equal(first.coveredFiles, 1)
    assert.equal(first.allowlistedFiles, 1)
    assert.equal(first.scannedFiles, 1)
    assert.equal(first.violations.length, 1)
    assert.equal(first.violations[0].file, 'plugins/demo/src/client/Unowned.tsx')
    assert.equal(first.violations[0].rule, 'native-control')
    fs.rmSync(path.join(root, 'plugins/demo/src/client/Unowned.tsx'))
    const second = evaluateGlobalReuse(project, registry, null)
    assert.equal(second.ok, true)
    assert.equal(second.violations.length, 0)
    assert.equal(second.scannedFiles, 0)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
