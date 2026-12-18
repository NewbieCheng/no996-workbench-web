import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  DOUBAO_CLI_PROVIDER_ID,
  DSH_VERSION,
  PLUGIN_NAME,
  PROVIDER_ID,
  SDK_VERSION,
  defaultDataRoot,
  findLocalNodeExecutable,
  isSupportedNode,
  isValidModelId,
  readInstalledPlugin,
  readSdkVersion,
  readSubscriptionConfig,
  resolveDshCli,
  resolveWorkbenchPaths,
  writeSubscriptionConfig,
} from '../../../server/runtime/config.ts'
import { buildRuntimeEnv, describeEnvPresence, filterPathValue } from '../../../server/runtime/environment.ts'

const tempDirs: string[] = []
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'no996-runtime-config-'))
  tempDirs.push(dir)
  return dir
}

test.after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

test('Node version gate matches the locked DSH engines constraint', () => {
  assert.equal(isSupportedNode('24.22.3'), true)
  assert.equal(isSupportedNode('24.23.0'), true)
  assert.equal(isSupportedNode('24.22.2'), false)
  assert.equal(isSupportedNode('24.20.0'), false)
  assert.equal(isSupportedNode('25.99.99'), false)
  assert.equal(isSupportedNode('26.13.1'), true)
  assert.equal(isSupportedNode('26.13.0'), false)
  assert.equal(isSupportedNode('27.0.0'), true)
  assert.equal(isSupportedNode('not-a-version'), false)
})

test('workbench paths default under per-OS app data and honor explicit overrides', () => {
  const win = defaultDataRoot({ APPDATA: 'C:\\Users\\demo\\AppData\\Roaming' }, 'win32', 'C:\\Users\\demo')
  assert.equal(win, join('C:\\Users\\demo\\AppData\\Roaming', 'no996-workbench'))
  const mac = defaultDataRoot({}, 'darwin', '/Users/demo')
  assert.equal(mac, '/Users/demo/Library/Application Support/no996-workbench')
  const linux = defaultDataRoot({ XDG_DATA_HOME: '/home/demo/.data' }, 'linux', '/home/demo')
  assert.equal(linux, '/home/demo/.data/no996-workbench')
  const overrideRoot = tempDir()
  const overridden = defaultDataRoot({ WORKBENCH_DATA_ROOT: overrideRoot }, 'linux', '/home/demo')
  assert.equal(overridden, overrideRoot)

  const root = tempDir()
  const paths = resolveWorkbenchPaths({ rootDir: root })
  assert.equal(paths.rootDir, root)
  assert.equal(paths.dshHome, join(root, 'dsh-home'))
  assert.equal(paths.workspaceDir, join(root, 'workspace'))
  assert.equal(paths.configPath, join(root, 'subscription.json'))

  const privateHome = join(root, 'private-home')
  const custom = resolveWorkbenchPaths({
    rootDir: root,
    dshHome: privateHome,
    workspaceDir: 'custom-workspace',
    configPath: 'config/model.json',
  })
  assert.equal(custom.dshHome, privateHome)
  assert.equal(custom.workspaceDir, join(root, 'custom-workspace'))
  assert.equal(custom.configPath, join(root, 'config', 'model.json'))
})

test('child environment is allowlisted, strips desktop DSH PATH entries, and forces DSH_HOME', () => {
  const source: NodeJS.ProcessEnv = {
    SystemRoot: 'C:\\Windows',
    PATH: [
      'C:\\Windows\\System32',
      'F:\\apps\\DSH_harness\\resources\\app.asar\\dsh',
      'C:\\Program Files\\nodejs',
      'C:\\Users\\demo\\AppData\\Local\\DeepSeek-Harness',
    ].join(';'),
    OPENAI_API_KEY: 'sk-should-not-leak',
    ANTHROPIC_API_KEY: 'sk-ant-should-not-leak',
    DEEPSEEK_API_KEY: 'sk-deepseek-should-not-leak',
    GITHUB_TOKEN: 'ghp_should_not_leak',
    NODE_OPTIONS: '--require ./evil.cjs',
    NODE_EXTRA_CA_CERTS: 'C:\\certs\\corp.pem',
    HTTPS_PROXY: 'http://user:password@proxy.local:8080',
    DSH_HOME: 'C:\\Users\\demo\\AppData\\Roaming\\deepseek-harness',
    WORKBENCH_DATA_ROOT: 'C:\\somewhere\\else',
    APPDATA: 'C:\\Users\\demo\\AppData\\Roaming',
    TEMP: 'C:\\Temp',
    LANG: 'zh_CN.UTF-8',
  }
  const env = buildRuntimeEnv(source, { dshHome: 'C:\\wb-private\\dsh-home' })
  assert.equal(env.DSH_HOME, 'C:\\wb-private\\dsh-home')
  assert.equal(env.SystemRoot, 'C:\\Windows')
  assert.equal(env.NODE_EXTRA_CA_CERTS, 'C:\\certs\\corp.pem')
  assert.equal(env.HTTPS_PROXY, 'http://user:password@proxy.local:8080')
  assert.equal(env.APPDATA, 'C:\\Users\\demo\\AppData\\Roaming')
  assert.equal(env.LANG, 'zh_CN.UTF-8')
  assert.equal('OPENAI_API_KEY' in env, false)
  assert.equal('ANTHROPIC_API_KEY' in env, false)
  assert.equal('DEEPSEEK_API_KEY' in env, false)
  assert.equal('GITHUB_TOKEN' in env, false)
  assert.equal('NODE_OPTIONS' in env, false)
  assert.equal('WORKBENCH_DATA_ROOT' in env, false)
  const pathValue = env.PATH ?? env.Path ?? ''
  assert.match(pathValue, /Windows\\System32/i)
  assert.match(pathValue, /Program Files\\nodejs/i)
  assert.doesNotMatch(pathValue, /DSH_harness|app\.asar|DeepSeek-Harness/i)

  const lower = buildRuntimeEnv({ Path: 'C:\\Windows;C:\\tools', openai_api_key: 'nope' }, { dshHome: '/tmp/home' })
  assert.equal(lower.Path, 'C:\\Windows;C:\\tools')
  assert.equal('openai_api_key' in lower, false)
  assert.equal(lower.DSH_HOME, '/tmp/home')
})

test('environment presence reports only booleans and PATH filtering keeps ordinary entries', () => {
  assert.equal(filterPathValue('C:\\a;C:\\b'), 'C:\\a;C:\\b')
  const summary = describeEnvPresence({
    HTTPS_PROXY: 'http://secret@proxy',
    NODE_EXTRA_CA_CERTS: 'C:\\secret\\ca.pem',
  })
  assert.deepEqual(summary, { proxy: true, tls: false, caCertificate: true })
  assert.deepEqual(describeEnvPresence({}), { proxy: false, tls: false, caCertificate: false })
  assert.equal(JSON.stringify(summary).includes('secret'), false)
})

test('public subscription config round-trips and rejects malformed content', () => {
  const root = tempDir()
  const configPath = join(root, 'nested', 'subscription.json')
  assert.deepEqual(readSubscriptionConfig(configPath), { ok: false, reason: 'missing' })
  const written = writeSubscriptionConfig(configPath, 'gpt-6.3-astra')
  assert.deepEqual(written, { provider: PROVIDER_ID, model: 'gpt-6.3-astra' })
  const parsed = JSON.parse(readFileSync(configPath, 'utf8')) as Record<string, unknown>
  assert.equal(parsed.version, 1)
  assert.equal(parsed.provider, 'openai-codex')
  assert.equal(parsed.model, 'gpt-6.3-astra')
  assert.equal('accessToken' in parsed || 'token' in parsed || 'apiKey' in parsed, false)
  assert.deepEqual(readSubscriptionConfig(configPath), {
    ok: true,
    config: { provider: PROVIDER_ID, model: 'gpt-6.3-astra' },
  })
  const doubaoWritten = writeSubscriptionConfig(configPath, 'seed-2-2-preview', DOUBAO_CLI_PROVIDER_ID)
  assert.deepEqual(doubaoWritten, { provider: 'doubao-cli', model: 'seed-2-2-preview' })
  assert.deepEqual(readSubscriptionConfig(configPath), {
    ok: true,
    config: { provider: DOUBAO_CLI_PROVIDER_ID, model: 'seed-2-2-preview' },
  })

  writeFileSync(configPath, '{ not json', 'utf8')
  assert.deepEqual(readSubscriptionConfig(configPath), { ok: false, reason: 'invalid' })
  writeFileSync(configPath, JSON.stringify({ provider: 'deepseek-official', model: 'x' }), 'utf8')
  assert.deepEqual(readSubscriptionConfig(configPath), { ok: false, reason: 'unsupported_provider' })
  writeFileSync(configPath, JSON.stringify({ provider: PROVIDER_ID, model: 'bad model' }), 'utf8')
  assert.deepEqual(readSubscriptionConfig(configPath), { ok: false, reason: 'invalid_model' })
  assert.equal(isValidModelId('gpt-6.3-astra'), true)
  assert.equal(isValidModelId('model/with:allowed-dots_1'), true)
  assert.equal(isValidModelId(''), false)
  assert.equal(isValidModelId('x'.repeat(201)), false)
  assert.throws(() => writeSubscriptionConfig(configPath, 'bad model'))
  assert.throws(() => writeSubscriptionConfig(configPath, 'seed-2-2-preview', 'unknown' as never))
})

test('installed plugin inspection is read-only and does not create profiles', () => {
  const root = tempDir()
  const dshHome = join(root, 'dsh-home')
  assert.deepEqual(readInstalledPlugin(dshHome, 'sdk'), {
    profile: 'sdk',
    declared: false,
    installed: false,
    version: null,
  })
  const profileDir = join(dshHome, 'profiles', 'sdk')
  mkdirSync(join(profileDir, 'node_modules', PLUGIN_NAME), { recursive: true })
  writeFileSync(
    join(profileDir, 'package.json'),
    JSON.stringify({ dependencies: { [PLUGIN_NAME]: '3.4.0' }, dsh: { profile: { bundles: [PLUGIN_NAME] } } }),
  )
  writeFileSync(
    join(profileDir, 'node_modules', PLUGIN_NAME, 'package.json'),
    JSON.stringify({ name: PLUGIN_NAME, version: '3.4.0' }),
  )
  assert.deepEqual(readInstalledPlugin(dshHome, 'sdk'), {
    profile: 'sdk',
    declared: true,
    installed: true,
    version: '3.4.0',
  })
  assert.equal(readInstalledPlugin(dshHome, 'web').installed, false)
})

test('project-local Node, same-version DSH CLI, and SDK are discoverable', () => {
  const root = process.cwd()
  const nodePath = findLocalNodeExecutable(root)
  assert.ok(nodePath !== null)
  const dsh = resolveDshCli(root)
  assert.ok(dsh !== null)
  assert.equal(dsh?.packageVersion, DSH_VERSION)
  assert.equal(readSdkVersion(root), SDK_VERSION)
})
