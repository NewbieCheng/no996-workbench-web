import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  DSH_VERSION,
  PLUGIN_NAME,
  SDK_VERSION,
  readInstalledPlugin,
  readSubscriptionConfig,
} from '../../../server/runtime/config.ts'
import {
  inspectSetup,
  parseSetupArgs,
  runSetup,
} from '../../../scripts/setup-subscription.mjs'

const tempDirs: string[] = []
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'no996-setup-'))
  tempDirs.push(dir)
  return dir
}

test.after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

function captureIo(extra: Record<string, unknown> = {}) {
  let stdout = ''
  let stderr = ''
  return {
    io: {
      stdout: { write: (chunk: string) => { stdout += chunk; return true } },
      stderr: { write: (chunk: string) => { stderr += chunk; return true } },
      isTTY: false,
      env: { PATH: process.env.PATH ?? process.env.Path ?? '' },
      ...extra,
    },
    stdout: () => stdout,
    stderr: () => stderr,
  }
}

test('setup arguments are explicit and reject unknown flags or invalid model ids', () => {
  assert.deepEqual(parseSetupArgs([]), {
    rootDir: undefined,
    dshHome: undefined,
    workspaceDir: undefined,
    model: undefined,
    provider: undefined,
    install: false,
    login: false,
    verify: false,
    help: false,
  })
  const parsed = parseSetupArgs([
    '--root',
    'relative-root',
    '--dsh-home',
    'private-home',
    '--workspace=work-dir',
    '--model=gpt-6.3-astra',
    '--provider=doubao-cli',
    '--install',
    '--login',
    '--verify',
  ])
  assert.equal(parsed.rootDir, join(process.cwd(), 'relative-root'))
  assert.equal(parsed.dshHome, join(process.cwd(), 'private-home'))
  assert.equal(parsed.workspaceDir, join(process.cwd(), 'work-dir'))
  assert.equal(parsed.model, 'gpt-6.3-astra')
  assert.equal(parsed.install, true)
  assert.equal(parsed.login, true)
  assert.equal(parsed.verify, true)
  assert.throws(() => parseSetupArgs(['--unknown']), /未知参数/)
  assert.throws(() => parseSetupArgs(['--root']), /需要一个目录/)
  assert.throws(() => parseSetupArgs(['--dsh-home']), /需要一个目录/)
  assert.throws(() => parseSetupArgs(['--workspace']), /需要一个目录/)
  assert.throws(() => parseSetupArgs(['--model']), /需要一个模型 ID/)
  assert.throws(() => parseSetupArgs(['--model', 'bad model']), /模型 ID 格式无效/)
  assert.throws(() => parseSetupArgs(['--provider', 'unknown']), /供应方 ID 无效/)
  assert.equal(parseSetupArgs(['--help']).help, true)
})

test('default inspection is read-only and reports the locked tool versions and private paths', () => {
  const root = tempDir()
  const info = inspectSetup({
    rootDir: root,
    env: {
      PATH: process.env.PATH ?? process.env.Path ?? '',
      OPENAI_API_KEY: 'sk-never-print',
      HTTPS_PROXY: 'http://user:proxy-secret@proxy.local:8080',
    },
  })
  assert.equal(info.paths.rootDir, root)
  assert.equal(info.paths.dshHome, join(root, 'dsh-home'))
  assert.equal(info.paths.workspaceDir, join(root, 'workspace'))
  assert.equal(info.node.source, 'project')
  assert.equal(info.node.supported, true)
  assert.equal(info.dsh?.packageVersion, DSH_VERSION)
  assert.equal(info.dshVersion, DSH_VERSION)
  assert.equal(info.sdkVersion, SDK_VERSION)
  assert.equal(info.config.ok, false)
  assert.equal(info.webPlugin.installed, false)
  assert.equal(info.sdkPlugin.installed, false)
  assert.equal(info.envPresence.proxy, true)
  assert.equal(existsSync(join(root, 'dsh-home')), false)
  assert.equal(existsSync(join(root, 'profiles')), false)
  assert.equal(existsSync(join(root, 'subscription.json')), false)
})

test('profile inspection reads only the workbench-private synthetic home', () => {
  const root = tempDir()
  const dshHome = join(root, 'dsh-home')
  for (const profile of ['web', 'sdk']) {
    const profileDir = join(dshHome, 'profiles', profile)
    mkdirSync(join(profileDir, 'node_modules', PLUGIN_NAME), { recursive: true })
    writeFileSync(
      join(profileDir, 'package.json'),
      JSON.stringify({ dependencies: { [PLUGIN_NAME]: '3.4.0' }, dsh: { profile: { bundles: [PLUGIN_NAME] } } }),
    )
    writeFileSync(
      join(profileDir, 'node_modules', PLUGIN_NAME, 'package.json'),
      JSON.stringify({ name: PLUGIN_NAME, version: '3.4.0' }),
    )
  }
  const info = inspectSetup({ rootDir: root, probe: false })
  assert.equal(info.webPlugin.installed, true)
  assert.equal(info.webPlugin.version, '3.4.0')
  assert.equal(info.sdkPlugin.installed, true)
  assert.equal(info.sdkPlugin.declared, true)
  assert.deepEqual(readInstalledPlugin(dshHome, 'sdk'), {
    profile: 'sdk',
    declared: true,
    installed: true,
    version: '3.4.0',
  })
  const otherRoot = tempDir()
  const overridden = inspectSetup({
    rootDir: otherRoot,
    dshHome,
    workspaceDir: join(otherRoot, 'custom-workspace'),
    probe: false,
  })
  assert.equal(overridden.paths.dshHome, dshHome)
  assert.equal(overridden.paths.workspaceDir, join(otherRoot, 'custom-workspace'))
  assert.equal(overridden.paths.configPath, join(otherRoot, 'subscription.json'))
  assert.equal(overridden.webPlugin.installed, true)
})

test('default run prints a sanitized plan, writes nothing, and does not install or log in', async () => {
  const root = tempDir()
  const capture = captureIo()
  const code = await runSetup(['--root', root], capture.io)
  assert.equal(code, 0)
  const output = capture.stdout()
  assert.match(output, /Codex 订阅配置检查/)
  assert.match(output, /DSH_HOME:/)
  assert.match(output, /profile: sdk/)
  assert.match(output, /未配置/)
  assert.match(output, /--install/)
  assert.doesNotMatch(output, /sk-never-print|proxy-secret/)
  assert.equal(existsSync(join(root, 'profiles')), false)
  assert.equal(existsSync(join(root, 'subscription.json')), false)
})

test('--model writes only the public workbench config; --login without installed plugins is refused', async () => {
  const root = tempDir()
  const capture = captureIo()
  const code = await runSetup(['--root', root, '--model', 'gpt-6.3-astra'], capture.io)
  assert.equal(code, 0)
  const configPath = join(root, 'subscription.json')
  assert.equal(readSubscriptionConfig(configPath).ok, true)
  const parsed = JSON.parse(readFileSync(configPath, 'utf8')) as Record<string, unknown>
  assert.equal(parsed.provider, 'openai-codex')
  assert.equal(parsed.model, 'gpt-6.3-astra')
  assert.equal(existsSync(join(root, 'profiles')), false)

  const doubaoCause = await runSetup(
    ['--root', root, '--model', 'seed-2-2-preview', '--provider', 'doubao-cli'],
    captureIo().io,
  )
  assert.equal(doubaoCause, 0)
  assert.deepEqual(readSubscriptionConfig(configPath), {
    ok: true,
    config: { provider: 'doubao-cli', model: 'seed-2-2-preview' },
  })

  const loginCapture = captureIo()
  const loginCode = await runSetup(['--root', root, '--login'], loginCapture.io)
  assert.equal(loginCode, 1)
  assert.match(loginCapture.stderr(), /都需要先安装/)
  assert.equal(existsSync(join(root, 'profiles')), false)
})

test('--verify performs only an SDK handshake check and reports setup_required without a model', async () => {
  const root = tempDir()
  const capture = captureIo()
  const code = await runSetup(['--root', root, '--verify'], capture.io)
  assert.equal(code, 1)
  assert.match(capture.stdout(), /SDK 握手检查: state=setup_required/)
  assert.equal(existsSync(join(root, 'dsh-home')), false)
})
