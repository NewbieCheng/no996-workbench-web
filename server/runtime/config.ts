/**
 * Workbench-owned runtime paths, public subscription configuration, and
 * same-version package discovery. No credentials are read or written here.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join, posix, resolve, win32 } from 'node:path'

export const WORKBENCH_APP_DIR = 'no996-workbench'
export const PROVIDER_ID = 'openai-codex' as const
export const DOUBAO_CLI_PROVIDER_ID = 'doubao-cli' as const
export const DSH_PROFILE = 'sdk'
export const LOGIN_PROFILE = 'web'
export const PLUGIN_NAME = 'dsh-codex-subscription'
export const PLUGIN_VERSION = '3.4.0'
export const PLUGIN_SPEC = `${PLUGIN_NAME}@${PLUGIN_VERSION}`
export const SDK_PACKAGE = '@deepseek-ai/dsh-sdk-client'
export const SDK_VERSION = '0.3.0-rc.3'
export const DSH_PACKAGE = '@deepseek-ai/dsh'
export const DSH_VERSION = '0.3.0-rc.3'
export const SUBSCRIPTION_CONFIG_FILENAME = 'subscription.json'
export const SUBSCRIPTION_CONFIG_VERSION = 1
export const MAX_MODEL_ID_LENGTH = 200

/** Match the `engines` constraint of the locked DSH packages. */
export function isSupportedNode(version: string): boolean {
  const [major, minor, patch] = version.split('.').map(Number)
  if (![major, minor, patch].every(Number.isFinite)) return false
  return (
    (major === 24 && (minor! > 22 || (minor === 22 && patch! >= 3))) ||
    (major === 26 && (minor! > 13 || (minor === 13 && patch! >= 1))) ||
    major! > 26
  )
}

export function defaultDataRoot(
  env: NodeJS.ProcessEnv = process.env,
  platform: string = process.platform,
  home: string = homedir(),
): string {
  const override = env.WORKBENCH_DATA_ROOT?.trim()
  if (override) return resolve(override)
  if (platform === 'win32') {
    const appData = env.APPDATA?.trim() || env.LOCALAPPDATA?.trim() || win32.join(home, 'AppData', 'Roaming')
    return win32.join(appData, WORKBENCH_APP_DIR)
  }
  if (platform === 'darwin') {
    return posix.join(home, 'Library', 'Application Support', WORKBENCH_APP_DIR)
  }
  const xdg = env.XDG_DATA_HOME?.trim() || posix.join(home, '.local', 'share')
  return posix.join(xdg, WORKBENCH_APP_DIR)
}

export interface WorkbenchPathInput {
  rootDir?: string
  workspaceDir?: string
  dshHome?: string
  configPath?: string
  env?: NodeJS.ProcessEnv
  platform?: string
  home?: string
}

export interface WorkbenchPaths {
  rootDir: string
  workspaceDir: string
  dshHome: string
  configPath: string
}

/**
 * Resolve the workbench data root and its private children. Explicit values win;
 * relative overrides are resolved against the workbench data root.
 */
export function resolveWorkbenchPaths(input: WorkbenchPathInput = {}): WorkbenchPaths {
  const rootDir = resolve(
    input.rootDir ??
      defaultDataRoot(input.env ?? process.env, input.platform ?? process.platform, input.home ?? homedir()),
  )
  return {
    rootDir,
    workspaceDir: resolve(rootDir, input.workspaceDir ?? 'workspace'),
    dshHome: resolve(rootDir, input.dshHome ?? 'dsh-home'),
    configPath: resolve(rootDir, input.configPath ?? SUBSCRIPTION_CONFIG_FILENAME),
  }
}

export type SubscriptionProvider = typeof PROVIDER_ID | typeof DOUBAO_CLI_PROVIDER_ID

export function isSupportedProvider(value: unknown): value is SubscriptionProvider {
  return value === PROVIDER_ID || value === DOUBAO_CLI_PROVIDER_ID
}

export interface SubscriptionConfig {
  provider: SubscriptionProvider
  model: string
}

export type SubscriptionConfigRead =
  | { ok: true; config: SubscriptionConfig }
  | { ok: false; reason: 'missing' | 'invalid' | 'unsupported_provider' | 'invalid_model' }

/** Model ids are public identifiers, not secrets; reject whitespace/control noise. */
export function isValidModelId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_MODEL_ID_LENGTH &&
    /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(value)
  )
}

export function readSubscriptionConfig(configPath: string): SubscriptionConfigRead {
  let raw: string
  try {
    raw = readFileSync(configPath, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { ok: false, reason: 'missing' }
    return { ok: false, reason: 'invalid' }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, reason: 'invalid' }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, reason: 'invalid' }
  }
  const record = parsed as Record<string, unknown>
  const provider = record.provider === undefined ? PROVIDER_ID : record.provider
  if (!isSupportedProvider(provider)) {
    return { ok: false, reason: 'unsupported_provider' }
  }
  if (!isValidModelId(record.model)) return { ok: false, reason: 'invalid_model' }
  return { ok: true, config: { provider, model: record.model } }
}

/** Atomically replace the public model selection; credentials stay in DSH's own store. */
export function writeSubscriptionConfig(
  configPath: string,
  model: string,
  provider: SubscriptionProvider = PROVIDER_ID,
): SubscriptionConfig {
  if (!isValidModelId(model)) throw new Error('invalid model id')
  if (!isSupportedProvider(provider)) throw new Error('invalid provider id')
  const config: SubscriptionConfig = { provider, model }
  mkdirSync(dirname(configPath), { recursive: true })
  const tempPath = `${configPath}.${process.pid}.${Date.now()}.tmp`
  const body = `${JSON.stringify({ version: SUBSCRIPTION_CONFIG_VERSION, ...config }, null, 2)}\n`
  try {
    writeFileSync(tempPath, body, 'utf8')
    renameSync(tempPath, configPath)
  } catch (error) {
    try {
      rmSync(tempPath, { force: true })
    } catch {
      // Best-effort cleanup only.
    }
    throw error
  }
  return config
}

export function findLocalNodeExecutable(projectRoot: string): string | null {
  for (const candidate of [
    join(projectRoot, 'node_modules', 'node', 'bin', 'node.exe'),
    join(projectRoot, 'node_modules', 'node', 'bin', 'node'),
  ]) {
    if (existsSync(candidate)) return candidate
  }
  return null
}

export function readLocalNodeVersion(projectRoot: string): string | null {
  try {
    const manifest = JSON.parse(readFileSync(join(projectRoot, 'node_modules', 'node', 'package.json'), 'utf8')) as {
      version?: unknown
    }
    return typeof manifest.version === 'string' ? manifest.version : null
  } catch {
    return null
  }
}

function packageVersionFrom(rootDir: string, packageName: string): string | null {
  try {
    const require = createRequire(join(rootDir, 'package.json'))
    const manifestPath = require.resolve(`${packageName}/package.json`)
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as { version?: unknown }
    return typeof manifest.version === 'string' ? manifest.version : null
  } catch {
    return null
  }
}

export function readSdkVersion(rootDir: string): string | null {
  return packageVersionFrom(rootDir, SDK_PACKAGE)
}

export interface ResolvedDshCli {
  binPath: string
  packageVersion: string
}

/** Resolve the same-version CLI shipped with the installed SDK dependency tree. */
export function resolveDshCli(rootDir: string): ResolvedDshCli | null {
  try {
    const require = createRequire(join(rootDir, 'package.json'))
    const manifestPath = require.resolve(`${DSH_PACKAGE}/package.json`)
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      version?: unknown
      bin?: string | Record<string, unknown>
    }
    const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.dsh
    if (typeof bin !== 'string' || bin.length === 0 || typeof manifest.version !== 'string') return null
    const binPath = resolve(dirname(manifestPath), bin)
    if (!existsSync(binPath)) return null
    return { binPath, packageVersion: manifest.version }
  } catch {
    return null
  }
}

export function profileDirectory(dshHome: string, profile: string): string {
  return join(dshHome, 'profiles', profile)
}

export interface InstalledPlugin {
  profile: string
  declared: boolean
  installed: boolean
  version: string | null
}

/** Read-only check of one workbench-private profile. Never reads credentials. */
export function readInstalledPlugin(dshHome: string, profile: string): InstalledPlugin {
  const profileDir = profileDirectory(dshHome, profile)
  let declared = false
  try {
    const manifest = JSON.parse(readFileSync(join(profileDir, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, unknown>
      dsh?: { profile?: { bundles?: unknown } }
    }
    declared =
      typeof manifest.dependencies?.[PLUGIN_NAME] === 'string' ||
      (Array.isArray(manifest.dsh?.profile?.bundles) &&
        manifest.dsh.profile.bundles.includes(PLUGIN_NAME))
  } catch {
    // An absent or unreadable profile is simply not configured.
  }
  let version: string | null = null
  try {
    const manifest = JSON.parse(
      readFileSync(join(profileDir, 'node_modules', PLUGIN_NAME, 'package.json'), 'utf8'),
    ) as { version?: unknown }
    version = typeof manifest.version === 'string' ? manifest.version : null
  } catch {
    // Missing plugin package.
  }
  return { profile, declared, installed: version !== null, version }
}
