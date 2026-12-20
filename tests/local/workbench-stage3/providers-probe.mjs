/**
 * Phase 3 step 09 provider/model read-only probe.
 *
 * Real official @deepseek-ai/dsh 0.3.0-rc.4 Web Host launched through
 * server/native with a fresh OS-temp DSH_HOME + workspace and loopback port 0.
 * No fake/real model calls, no provider endpoint calls, no personal profile or
 * credential reads, no repository writes.
 *
 * Run from repository root:
 *   node_modules/node/bin/node.exe --experimental-strip-types tests/local/workbench-stage3/providers-probe.mjs
 */
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { startOfficialHost } from '../../../server/native/index.ts'

const repoRoot = resolve('.')
const runRoot = await mkdtemp(join(tmpdir(), 'no996-providers09-'))
const dshHome = join(runRoot, 'dsh-home')
const workspaceDir = join(runRoot, 'workspace')
await mkdir(workspaceDir, { recursive: true })

const results = {}
const assertions = []
function check(name, condition, detail = '') {
  assertions.push({ name, ok: Boolean(condition), ...(detail ? { detail } : {}) })
  if (!condition) throw new Error(`CHECK FAILED: ${name}${detail ? ' :: ' + detail : ''}`)
}

let host
try {
  host = await startOfficialHost({
    repoRoot,
    dshHome,
    workspaceDir,
    env: { NO996_TELEMETRY_DISABLED: '1' },
    startupTimeoutMs: 120_000,
  })
  results.version = host.version
  const origin = host.origin

  const login = await fetch(host.loginUrl, { redirect: 'manual' })
  const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0]
  check('official login establishes a loopback session', cookie.startsWith('dsh-auth-'), `status=${login.status}`)

  async function rpc(method, args = {}, withCookie = true) {
    const rpcId = randomUUID()
    const headers = {
      origin,
      'content-type': 'application/json',
      ...(withCookie ? { cookie } : {}),
    }
    const response = await fetch(`${origin}/api/${method}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ type: 'client-request', rpcId, method, payload: { args } }),
    })
    const text = await response.text()
    let body = null
    try { body = text ? JSON.parse(text) : null } catch { /* non-json */ }
    const validEnvelope = body !== null && body.type === 'server-response' && body.rpcId === rpcId
    return {
      httpStatus: response.status,
      envelope: validEnvelope,
      ok: validEnvelope && body.result?.ok === true,
      value: validEnvelope ? body.result?.value : undefined,
      errorCode: validEnvelope && body.result?.ok !== true
        ? (body.result?.error?.code ?? body.result?.error?.httpStatus ?? body.result?.error?.message ?? 'UNKNOWN')
        : undefined,
    }
  }

  // Read-only official provider directory over the real loopback Host.
  const providers = await rpc('llm/listProviders')
  const directory = await rpc('llm/listConfigurableProviders')
  const catalog = await rpc('models/catalog')
  const presets = await rpc('agentPresets/list')
  const bundles = await rpc('pluginManager/listBundles', {})
  const plugins = await rpc('pluginManager/listPlugins')
  const settings = await rpc('settings/describe')
  const unauthenticated = await rpc('llm/listProviders', {}, false)

  results.rpc = {
    'llm/listProviders': {
      ok: providers.ok,
      httpStatus: providers.httpStatus,
      isArray: Array.isArray(providers.value),
      count: Array.isArray(providers.value) ? providers.value.length : null,
      ids: Array.isArray(providers.value) ? providers.value.map((item) => item?.id) : providers.errorCode,
      shape: Array.isArray(providers.value) ? providers.value.map((item) => Object.keys(item ?? {}).sort()) : providers.errorCode,
    },
    'llm/listConfigurableProviders': {
      ok: directory.ok,
      httpStatus: directory.httpStatus,
      isArray: Array.isArray(directory.value),
      count: Array.isArray(directory.value) ? directory.value.length : null,
      providers: Array.isArray(directory.value)
        ? directory.value.map((item) => ({
          provider: item?.provider,
          settingsNs: item?.settingsNs,
          declared: item?.declared ?? null,
          nativeAuth: item?.nativeAuth ? { oauth: item.nativeAuth.oauth, envCount: item.nativeAuth.env.length } : null,
        }))
        : directory.errorCode,
    },
    'models/catalog': {
      ok: catalog.ok,
      httpStatus: catalog.httpStatus,
      keys: catalog.value && typeof catalog.value === 'object' ? Object.keys(catalog.value).sort() : catalog.errorCode,
      default: catalog.value && typeof catalog.value === 'object'
        ? {
          provider: catalog.value.default?.provider ?? null,
          model: catalog.value.default?.model ?? null,
          reasoningEffort: catalog.value.default?.reasoningEffort ?? null,
          keys: Object.keys(catalog.value.default ?? {}).sort(),
        }
        : null,
      routableProviders: Array.isArray(catalog.value?.routableProviders) ? catalog.value.routableProviders.length : null,
      groups: Array.isArray(catalog.value?.groups) ? catalog.value.groups.length : null,
      failures: Array.isArray(catalog.value?.failures) ? catalog.value.failures.length : null,
    },
    'agentPresets/list': {
      ok: presets.ok,
      httpStatus: presets.httpStatus,
      ids: Array.isArray(presets.value?.presets) ? presets.value.presets.map((p) => p.id) : presets.errorCode,
    },
    'pluginManager/listBundles': {
      ok: bundles.ok,
      httpStatus: bundles.httpStatus,
      code: bundles.errorCode ?? null,
      names: Array.isArray(bundles.value)
        ? bundles.value.map((bundle) => bundle?.name ?? bundle?.package?.name ?? null).filter(Boolean)
        : null,
    },
    'pluginManager/listPlugins': {
      ok: plugins.ok,
      httpStatus: plugins.httpStatus,
      code: plugins.errorCode ?? null,
      count: Array.isArray(plugins.value) ? plugins.value.length : null,
      shape: Array.isArray(plugins.value) && plugins.value.length > 0
        ? Object.keys(plugins.value[0] ?? {}).sort()
        : null,
    },
    'settings/describe': {
      ok: settings.ok,
      httpStatus: settings.httpStatus,
      code: settings.errorCode ?? null,
      writable: typeof settings.value?.writable === 'boolean' ? settings.value.writable : null,
      namespaces: Array.isArray(settings.value?.namespaces)
        ? settings.value.namespaces.map((ns) => ns?.ns).filter((ns) => typeof ns === 'string').sort()
        : null,
    },
    'llm/listProviders (no session cookie)': {
      ok: unauthenticated.ok,
      httpStatus: unauthenticated.httpStatus,
      errorCode: unauthenticated.errorCode ?? null,
    },
  }

  check('llm/listProviders answers a read-only array', providers.ok && Array.isArray(providers.value))
  check('llm/listConfigurableProviders answers a read-only array', directory.ok && Array.isArray(directory.value))
  check('models/catalog answers default and array projections', catalog.ok
    && typeof catalog.value?.default === 'object'
    && Array.isArray(catalog.value?.routableProviders)
    && Array.isArray(catalog.value?.groups)
    && Array.isArray(catalog.value?.failures))
  check('agentPresets/list is readable', presets.ok && Array.isArray(presets.value?.presets))
  check('unauthenticated RPC is refused', unauthenticated.ok === false && unauthenticated.httpStatus >= 400)
  check('unauthenticated llm/listProviders is an HTTP auth refusal', unauthenticated.httpStatus === 401 || unauthenticated.httpStatus === 403)
  check('fresh stock profile has no subscription provider route registered', Array.isArray(providers.value)
    && !providers.value.some((item) => ['openai-codex', 'dsh-opencode-go'].includes(item?.id)))
  check('stock pi-ai directory exposes openai-codex and opencode-go as dormant declarations, not installed plugins', Array.isArray(directory.value)
    && directory.value.some((item) => item?.provider === 'openai-codex')
    && directory.value.some((item) => item?.provider === 'opencode-go')
    && !directory.value.some((item) => item?.provider === 'dsh-opencode-go'))
  check('fresh stock catalog exposes a default name but zero routable providers', catalog.ok
    && catalog.value.routableProviders.length === 0
    && catalog.value.groups.length === 0
    && typeof catalog.value.default?.provider === 'string'
    && typeof catalog.value.default?.model === 'string')

  console.log(JSON.stringify({ outcome: 'PASS', assertions: assertions.length, results }, null, 2))
} catch (error) {
  console.error(JSON.stringify({
    outcome: 'FAIL',
    message: error instanceof Error ? error.message : String(error),
    assertions,
    results,
  }, null, 2))
  process.exitCode = 1
} finally {
  if (host) await host.stop().catch(() => {})
  await rm(runRoot, { recursive: true, force: true }).catch(() => {})
}
