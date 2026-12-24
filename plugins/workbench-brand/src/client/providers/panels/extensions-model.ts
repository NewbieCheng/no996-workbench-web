/**
 * Pure state mapping for installed bundle rows. Every branch mirrors the
 * official pluginManager.listBundles result; missing loader data stays
 * honestly labeled instead of being treated as installed or enabled.
 */
import { EXTENSIONS_COPY, OPTIONAL_PLUGINS_META, PREINSTALLED_PLUGINS_META } from './extensions-config.ts'

export interface BundleStatusLite {
  readonly name: string
  readonly version?: string
  readonly installed: boolean
  readonly enabled: boolean
}

export interface PluginRowState {
  readonly stateLabel: string
  readonly active: boolean
}

export function pluginVersionLabel(name: string, version?: string): string {
  return `${name}${version ? `@${version}` : ''}`
}

export function userInstalledBundles(bundles: readonly BundleStatusLite[]): BundleStatusLite[] {
  const knownNames = new Set([
    ...PREINSTALLED_PLUGINS_META.map((item) => item.name),
    ...OPTIONAL_PLUGINS_META.map((item) => item.name),
  ])
  return bundles.filter((item) =>
    item.installed
    && !knownNames.has(item.name)
    && !item.name.startsWith('@deepseek-ai/')
    && !item.name.startsWith('no996-workbench-'),
  )
}

export function preinstalledRowState(
  live: BundleStatusLite | undefined,
  loading: boolean,
  hasLoader: boolean,
  bundleCount: number,
): PluginRowState {
  const stateLabel = !hasLoader
    ? EXTENSIONS_COPY.managedPreinstalled
    : loading && bundleCount === 0
      ? EXTENSIONS_COPY.loading
      : live?.enabled
        ? EXTENSIONS_COPY.enabled
        : live?.installed
          ? EXTENSIONS_COPY.installedNotEnabled
          : EXTENSIONS_COPY.pendingRegistration
  return { stateLabel, active: live?.enabled === true }
}

export function optionalRowState(live: BundleStatusLite | undefined): string {
  if (live?.enabled) return EXTENSIONS_COPY.optionalEnabled
  if (live?.installed) return EXTENSIONS_COPY.optionalInstalled
  return EXTENSIONS_COPY.optionalAvailable
}

export function userBundleStateLabel(enabled: boolean): string {
  return enabled ? EXTENSIONS_COPY.userEnabled : EXTENSIONS_COPY.userDisabled
}
