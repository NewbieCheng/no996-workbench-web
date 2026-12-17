/**
 * Explicit child-environment policy for the SDK-owned runtime process.
 *
 * The SDK's `env` option replaces the parent environment wholesale, so the
 * workbench forwards only system, certificate, proxy, locale, and package
 * manager runtime settings. Model credentials, DSH variables, desktop DSH
 * paths, and unrelated tokens are never copied.
 */

const PASSTHROUGH_KEYS = new Set([
  // Windows process essentials.
  'path',
  'pathext',
  'systemroot',
  'systemdrive',
  'windir',
  'comspec',
  'os',
  'processor_architecture',
  'processor_identifier',
  'number_of_processors',
  'programdata',
  'programfiles',
  'programfiles(x86)',
  'programw6432',
  'commonprogramfiles',
  'commonprogramfiles(x86)',
  'allusersprofile',
  'public',
  // User/home/temp locations used by Node and native tools.
  'home',
  'userprofile',
  'homedrive',
  'homepath',
  'username',
  'userdomain',
  'appdata',
  'localappdata',
  'temp',
  'tmp',
  'tmpdir',
  // Locale and terminal display.
  'lang',
  'lc_all',
  'lc_ctype',
  'tz',
  'term',
  'colorterm',
  'no_color',
  // Proxies and CA bundles (presence only is ever reported).
  'http_proxy',
  'https_proxy',
  'all_proxy',
  'no_proxy',
  'node_extra_ca_certs',
  'node_use_system_ca',
  'ssl_cert_file',
  'ssl_cert_dir',
  'requests_ca_bundle',
  'curl_ca_bundle',
  // Package-manager runtime settings needed by `dsh plugin`/pnpm.
  'npm_config_registry',
  'npm_config_proxy',
  'npm_config_https_proxy',
  'npm_config_cafile',
  'npm_config_strict_ssl',
  'pnpm_home',
  'pnpm_store_dir',
])

const DESKTOP_DSH_PATH_MARKERS = ['dsh_harness', 'deepseek-harness', 'deepseek harness', 'app.asar']

function looksLikeDesktopDshPath(entry: string): boolean {
  const normalized = entry.replaceAll('\\', '/').toLowerCase()
  return DESKTOP_DSH_PATH_MARKERS.some((marker) => normalized.includes(marker))
}

export function filterPathValue(value: string): string {
  const separator = process.platform === 'win32' ? ';' : ':'
  return value
    .split(separator)
    .filter((entry) => entry.length > 0 && !looksLikeDesktopDshPath(entry))
    .join(separator)
}

export interface RuntimeEnvOptions {
  dshHome: string
}

/**
 * Build the complete environment for the runtime child. `DSH_HOME` always
 * points at the workbench-private home, regardless of the parent's value.
 */
export function buildRuntimeEnv(
  source: NodeJS.ProcessEnv,
  options: RuntimeEnvOptions,
): NodeJS.ProcessEnv {
  const result: NodeJS.ProcessEnv = {}
  for (const [key, value] of Object.entries(source)) {
    if (typeof value !== 'string') continue
    if (!PASSTHROUGH_KEYS.has(key.toLowerCase())) continue
    result[key] = key.toLowerCase() === 'path' ? filterPathValue(value) : value
  }
  result.DSH_HOME = options.dshHome
  return result
}

export interface EnvPresenceSummary {
  proxy: boolean
  tls: boolean
  caCertificate: boolean
}

/** Only presence is exposed; values (which may contain credentials) are never returned. */
export function describeEnvPresence(source: NodeJS.ProcessEnv): EnvPresenceSummary {
  const has = (name: string): boolean => {
    const value = source[name] ?? source[name.toUpperCase()] ?? source[name.toLowerCase()]
    return typeof value === 'string' && value.trim().length > 0
  }
  return {
    proxy: ['HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY'].some(has),
    tls: has('NODE_USE_SYSTEM_CA'),
    caCertificate: ['NODE_EXTRA_CA_CERTS', 'SSL_CERT_FILE', 'SSL_CERT_DIR', 'REQUESTS_CA_BUNDLE', 'CURL_CA_BUNDLE'].some(
      has,
    ),
  }
}
