import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRuntime } from '../../../server/runtime/index.ts'
import { DOUBAO_CLI_PROVIDER_ID, writeSubscriptionConfig } from '../../../server/runtime/config.ts'
import { createFakeSdk, fakeSdkLoader } from '../runtime/fake-sdk.ts'

const tempDirs: string[] = []
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'no996-doubao-runtime-'))
  tempDirs.push(dir)
  return dir
}

test.after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

test('runtime selects the doubao-cli provider from public config and keeps the Cordis patch', async () => {
  const root = tempDir()
  writeSubscriptionConfig(join(root, 'subscription.json'), 'seed-2-2-preview', DOUBAO_CLI_PROVIDER_ID)
  const fake = createFakeSdk()
  const runtime = createRuntime({
    rootDir: root,
    env: { PATH: 'C:\\Windows\\System32', APPDATA: join(root, 'appdata') },
    loadSdk: fakeSdkLoader(fake),
    initializeTimeoutMs: 1234,
  })
  try {
    const status = await runtime.start()
    assert.equal(status.state, 'ready')
    assert.equal(status.provider, 'doubao-cli')
    assert.equal(status.model, 'seed-2-2-preview')
    const options = fake.last().options as { provider?: string; model?: string; patches?: string[] }
    assert.equal(options.provider, 'doubao-cli')
    assert.equal(options.model, 'seed-2-2-preview')
    assert.ok(Array.isArray(options.patches))
    assert.ok(options.patches!.some((entry) => /plugins[\\/]doubao-cli[\\/]cordis\.patch\.yml$/.test(entry)))
  } finally {
    await runtime.close()
  }
})

test('explicit runtime provider override wins over the saved default', async () => {
  const root = tempDir()
  writeSubscriptionConfig(join(root, 'subscription.json'), 'gpt-6.3-astra')
  const fake = createFakeSdk()
  const runtime = createRuntime({
    rootDir: root,
    provider: DOUBAO_CLI_PROVIDER_ID,
    model: 'seed-2-2-preview',
    env: { PATH: 'C:\\Windows\\System32', APPDATA: join(root, 'appdata') },
    loadSdk: fakeSdkLoader(fake),
  })
  try {
    const status = await runtime.start()
    assert.equal(status.provider, 'doubao-cli')
    assert.equal(status.model, 'seed-2-2-preview')
    assert.equal((fake.last().options as { provider?: string }).provider, 'doubao-cli')
  } finally {
    await runtime.close()
  }
})