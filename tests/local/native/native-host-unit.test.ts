import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, parse, resolve } from 'node:path'
import test from 'node:test'
import {
  OfficialHostError,
  Redactor,
  buildChildEnvironment,
  redactSecrets,
  resolveDedicatedDirectories,
  startOfficialHost,
} from '../../../server/native/index.ts'

const repoRoot = resolve(process.cwd())
const verifyRoot = join(repoRoot, '.verify', 'p1-native', 'unit-placeholder')
const validHome = join(verifyRoot, 'dsh-home')
const validWorkspace = join(verifyRoot, 'workspace')
const hasLocalAppData = typeof process.env.LOCALAPPDATA === 'string' && process.env.LOCALAPPDATA !== ''
const hasRoamingAppData = typeof process.env.APPDATA === 'string' && process.env.APPDATA !== ''

function expectHostError(fn: () => unknown, code: string): void {
  assert.throws(fn, (error: unknown) => {
    assert.ok(error instanceof OfficialHostError, `expected OfficialHostError, got ${String(error)}`)
    assert.equal(error.code, code)
    return true
  })
}

async function expectAsyncHostError(promise: Promise<unknown>, code: string): Promise<OfficialHostError> {
  let captured: unknown
  await assert.rejects(promise, (error: unknown) => {
    captured = error
    return true
  })
  assert.ok(captured instanceof OfficialHostError, `expected OfficialHostError, got ${String(captured)}`)
  assert.equal(captured.code, code)
  return captured
}

test('redactSecrets removes login tokens, cookies, bearer values and known secrets', () => {
  const token = 'tok_abc123DEF456+/='
  const encoded = encodeURIComponent(token)
  const url = `http://127.0.0.1:43123/?token=${encoded}`
  const out = redactSecrets(
    `dsh web: ${url} Authorization: Bearer abcdefghijklmnop Set-Cookie: dsh-auth-x=secretvalue; Path=/ api_key=rawsecret123 known=my-explicit-secret-value`,
    ['my-explicit-secret-value', token],
  )
  assert.ok(!out.includes(encoded))
  assert.ok(!out.includes(token))
  assert.ok(!out.includes('abcdefghijklmnop'))
  assert.ok(!out.includes('secretvalue'))
  assert.ok(!out.includes('rawsecret123'))
  assert.ok(!out.includes('my-explicit-secret-value'))
  assert.ok(out.includes('dsh web: http://127.0.0.1:43123/?token=[REDACTED]'))
})

test('Redactor masks secrets added after construction (startup token variants)', () => {
  const redactor = new Redactor(['initial-secret-value'])
  redactor.addSecret('later-secret-value')
  const output = redactor.redact('initial-secret-value and later-secret-value plus later-secret-value')
  assert.equal(output, '[REDACTED] and [REDACTED] plus [REDACTED]')
  assert.equal(redactor.redact('plain http://127.0.0.1:5000/?a=1&token=abc%2Fdef&b=2 end'), 'plain http://127.0.0.1:5000/?a=1&token=[REDACTED]&b=2 end')
})

test('resolveDedicatedDirectories accepts dedicated directories under the repository', () => {
  const result = resolveDedicatedDirectories({ repoRoot, dshHome: validHome, workspaceDir: validWorkspace })
  assert.equal(result.repoRoot, resolve(repoRoot))
  assert.equal(result.dshHome, resolve(validHome))
  assert.equal(result.workspaceDir, resolve(validWorkspace))
  assert.equal(existsSync(validHome), false, 'validation must not create directories')
})

test('resolveDedicatedDirectories rejects roots, real home, sensitive home dirs and unsafe locations', () => {
  const input = (dshHome: string, workspaceDir = validWorkspace) => () => resolveDedicatedDirectories({ repoRoot, dshHome, workspaceDir })
  expectHostError(input(parse(repoRoot).root), 'UNSAFE_PATH')
  expectHostError(input(homedir()), 'UNSAFE_PATH')
  expectHostError(input(dirname(homedir())), 'UNSAFE_PATH')
  expectHostError(input(join(homedir(), '.dsh')), 'UNSAFE_PATH')
  expectHostError(input(join(homedir(), '.dsh', 'profiles', 'web')), 'UNSAFE_PATH')
  expectHostError(input(join(homedir(), '.ssh')), 'UNSAFE_PATH')
  expectHostError(input(join(homedir(), 'Desktop')), 'UNSAFE_PATH')
  expectHostError(input(tmpdir()), 'UNSAFE_PATH')
  expectHostError(input(dirname(tmpdir())), 'UNSAFE_PATH')
  expectHostError(input(repoRoot), 'UNSAFE_PATH')
  expectHostError(input(dirname(repoRoot)), 'UNSAFE_PATH')
  expectHostError(input(join(repoRoot, 'node_modules', 'x')), 'UNSAFE_PATH')
  expectHostError(input(join(repoRoot, '.git', 'x')), 'UNSAFE_PATH')
  expectHostError(input('relative/dsh-home'), 'INVALID_OPTIONS')
  expectHostError(input(validHome, validHome), 'PATH_CONFLICT')
  expectHostError(input(validHome, join(validHome, 'workspace')), 'PATH_CONFLICT')
  expectHostError(input(join(validWorkspace, 'dsh-home'), validWorkspace), 'PATH_CONFLICT')
  expectHostError(input(join(repoRoot, 'package.json')), 'INVALID_PATH')
  expectHostError(() => resolveDedicatedDirectories({ repoRoot: join(repoRoot, 'does-not-exist-p1'), dshHome: validHome, workspaceDir: validWorkspace }), 'REPO_NOT_FOUND')
  if (hasLocalAppData) {
    expectHostError(input(join(process.env.LOCALAPPDATA as string, 'SomeOtherApp', 'dsh-home')), 'UNSAFE_PATH')
  }
})

test('resolveDedicatedDirectories allows the exact No996Workbench product root under AppData or ~/.no996-workbench', () => {
  const candidates: Array<{ dshHome: string; workspaceDir: string }> = [
    {
      dshHome: join(homedir(), '.no996-workbench', 'p1-unit-tests', 'spaces', 's1', 'dsh-home'),
      workspaceDir: join(homedir(), '.no996-workbench', 'p1-unit-tests', 'spaces', 's1', 'workspace'),
    },
  ]
  if (hasLocalAppData) {
    candidates.push({
      dshHome: join(process.env.LOCALAPPDATA as string, 'No996Workbench', 'p1-unit-tests', 'spaces', 's1', 'dsh-home'),
      workspaceDir: join(process.env.LOCALAPPDATA as string, 'No996Workbench', 'p1-unit-tests', 'spaces', 's1', 'workspace'),
    })
  }
  if (hasRoamingAppData) {
    candidates.push({
      dshHome: join(process.env.APPDATA as string, 'No996Workbench', 'p1-unit-tests', 'spaces', 's1', 'dsh-home'),
      workspaceDir: join(process.env.APPDATA as string, 'No996Workbench', 'p1-unit-tests', 'spaces', 's1', 'workspace'),
    })
  }
  for (const candidate of candidates) {
    const result = resolveDedicatedDirectories({ repoRoot, ...candidate })
    assert.equal(result.dshHome, resolve(candidate.dshHome))
    assert.equal(result.workspaceDir, resolve(candidate.workspaceDir))
    assert.equal(existsSync(result.dshHome), false, 'validation must not create directories')
  }
  if (hasLocalAppData) {
    // A lookalike sibling name is not the whitelisted product root.
    expectHostError(() => resolveDedicatedDirectories({
      repoRoot,
      dshHome: join(process.env.LOCALAPPDATA as string, 'No996WorkbenchEvil', 'spaces', 's1', 'dsh-home'),
      workspaceDir: validWorkspace,
    }), 'UNSAFE_PATH')
    // The product root may itself be the dedicated home.
    const root = join(process.env.LOCALAPPDATA as string, 'No996Workbench')
    const result = resolveDedicatedDirectories({ repoRoot, dshHome: root, workspaceDir: validWorkspace })
    assert.equal(result.dshHome, resolve(root))
  }
})

test('buildChildEnvironment strips inherited DSH_* and forces DSH_HOME', () => {
  const baseEnv = {
    PATH: 'C:\\fake\\bin',
    DSH_HOME: 'C:\\Users\\Administrator\\.dsh',
    DSH_WEB_URL: 'http://127.0.0.1:1/?token=inherited-secret-token',
    dsh_runtime_token: 'inherited-lowercase-token',
    DEEPSEEK_API_KEY: 'sk-inherited-secret-123456',
    NORMAL_VALUE: 'kept',
  }
  const prepared = buildChildEnvironment(baseEnv, {
    FOO: 'bar',
    DSH_TELEMETRY_DISABLED: '1',
    DEEPSEEK_API_KEY: 'sk-explicit-secret-987654',
  }, 'D:\\fake\\dsh-home')
  assert.equal(prepared.env.DSH_HOME, 'D:\\fake\\dsh-home')
  assert.equal(prepared.env.NORMAL_VALUE, 'kept')
  assert.equal(prepared.env.FOO, 'bar')
  assert.equal(prepared.env.DSH_TELEMETRY_DISABLED, '1')
  assert.equal(prepared.env.DSH_WEB_URL, undefined)
  assert.equal(prepared.env.dsh_runtime_token, undefined)
  assert.equal(prepared.env.DEEPSEEK_API_KEY, 'sk-explicit-secret-987654')
  assert.ok(prepared.secrets.includes('sk-inherited-secret-123456'))
  assert.ok(prepared.secrets.includes('sk-explicit-secret-987654'))
  const redacted = redactSecrets(`env: ${prepared.env.DEEPSEEK_API_KEY} inherited sk-inherited-secret-123456`, prepared.secrets)
  assert.equal(redacted.includes('sk-explicit-secret-987654'), false)
  assert.equal(redacted.includes('sk-inherited-secret-123456'), false)
})

test('buildChildEnvironment rejects overriding DSH_HOME or injecting DSH_WEB_URL', () => {
  expectHostError(() => buildChildEnvironment({}, { DSH_HOME: 'D:\\other-home' }, 'D:\\fake\\dsh-home'), 'UNSAFE_ENV')
  expectHostError(() => buildChildEnvironment({}, { dsh_home: 'D:\\other-home' }, 'D:\\fake\\dsh-home'), 'UNSAFE_ENV')
  expectHostError(() => buildChildEnvironment({}, { DSH_WEB_URL: 'http://127.0.0.1:1/?token=x' }, 'D:\\fake\\dsh-home'), 'UNSAFE_ENV')
  // Explicitly repeating the same DSH_HOME is tolerated and still normalized to the forced value.
  const same = buildChildEnvironment({}, { DSH_HOME: 'D:\\fake\\dsh-home' }, 'D:\\fake\\dsh-home')
  assert.equal(same.env.DSH_HOME, 'D:\\fake\\dsh-home')
})

test('startOfficialHost rejects unsafe options before creating directories or spawning', async () => {
  const freshHome = join(repoRoot, '.verify', 'p1-native', 'unit-not-created', 'dsh-home')
  const freshWorkspace = join(repoRoot, '.verify', 'p1-native', 'unit-not-created', 'workspace')
  const base = { repoRoot, dshHome: freshHome, workspaceDir: freshWorkspace }
  const wildcard = await expectAsyncHostError(startOfficialHost({ ...base, host: '0.0.0.0' }), 'UNSAFE_HOST')
  assert.ok(!String(wildcard.message).includes(freshHome))
  await expectAsyncHostError(startOfficialHost({ ...base, host: 'localhost' }), 'UNSAFE_HOST')
  await expectAsyncHostError(startOfficialHost({ ...base, port: 70000 }), 'INVALID_OPTIONS')
  await expectAsyncHostError(startOfficialHost({ ...base, port: 1.5 }), 'INVALID_OPTIONS')
  await expectAsyncHostError(startOfficialHost({ ...base, startupTimeoutMs: 0 }), 'INVALID_OPTIONS')
  await expectAsyncHostError(startOfficialHost({ ...base, patches: ['tests/local/native/fixtures/does-not-exist.yml'] }), 'PATCH_NOT_FOUND')
  await expectAsyncHostError(startOfficialHost({ ...base, patches: ['tests/local/native/fixtures'] }), 'PATCH_NOT_FOUND')
  await expectAsyncHostError(startOfficialHost({ ...base, env: { DSH_HOME: 'D:\\other' } }), 'UNSAFE_ENV')
  await expectAsyncHostError(startOfficialHost({ ...base, env: { DSH_WEB_URL: 'http://127.0.0.1:1/?token=abc' } }), 'UNSAFE_ENV')
  await expectAsyncHostError(startOfficialHost({ ...base, repoRoot: join(repoRoot, 'missing-repo-p1') }), 'REPO_NOT_FOUND')
  await expectAsyncHostError(startOfficialHost({ ...base, dshHome: homedir() }), 'UNSAFE_PATH')
  await expectAsyncHostError(startOfficialHost({ ...base, dshHome: join(freshHome, '..', 'workspace') }), 'PATH_CONFLICT')
  assert.equal(existsSync(join(repoRoot, '.verify', 'p1-native', 'unit-not-created')), false)
})
