/**
 * Redesigned settings section: 「预装与扩展插件」.
 *
 * The workbench does NOT manage model onboarding, keys or login — users
 * configure models in official DSH「设置 → 模型」and manage plugins in
 * official DSH「插件」. This panel only composes the real installed/enabled
 * status returned by the official pluginManager.listBundles RPC through the
 * controlled rows in ./panels/.
 */
import { useCallback, useEffect, useState } from 'react'
import { Boxes } from 'lucide-react'
import { EXTENSIONS_COPY, OPTIONAL_PLUGINS_META, PREINSTALLED_PLUGINS_META } from './panels/extensions-config.ts'
import { userInstalledBundles, type BundleStatusLite } from './panels/extensions-model.ts'
import { ExtensionsErrorAlert, ExtensionsHeader, ExtensionsIntroCard } from './panels/ExtensionsChrome.tsx'
import { OptionalPluginRow, PreinstalledPluginRow, UserInstalledBundleRow } from './panels/ExtensionsRows.tsx'

export { OPTIONAL_PLUGINS_META, PREINSTALLED_PLUGINS_META }
export type { BundleStatusLite }

export const EXTENSIONS_SECTION_ID = 'no996-extensions-guide'
export const EXTENSIONS_SECTION_LABEL = '预装与扩展插件'
export const EXTENSIONS_SECTION_ORDER = 11

export interface ExtensionsSettingsSectionProps {
  close?: () => void
  listBundles?: () => Promise<BundleStatusLite[]>
  openOfficialPlugins?: () => void
  openOfficialModels?: () => void
  openPanel?: (panelId: string) => void
}

export function ExtensionsSettingsIcon() {
  return <Boxes size={16} strokeWidth={1.75} aria-hidden="true" />
}

export function ExtensionsSettingsSection({
  listBundles,
  openOfficialPlugins,
  openOfficialModels,
  openPanel,
}: ExtensionsSettingsSectionProps) {
  const [bundles, setBundles] = useState<BundleStatusLite[]>([])
  const [loading, setLoading] = useState(Boolean(listBundles))
  const [error, setError] = useState<string | null>(null)
  const [copiedPkg, setCopiedPkg] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!listBundles) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const next = await listBundles()
      setBundles(Array.isArray(next) ? next : [])
    } catch (err) {
      setError(err instanceof Error ? err.message.slice(0, 140) : '读取插件状态失败')
    } finally {
      setLoading(false)
    }
  }, [listBundles])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const hasLoader = Boolean(listBundles)
  const byName = new Map(bundles.map((item) => [item.name, item]))
  const userBundles = userInstalledBundles(bundles)

  const copyName = (name: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(name).catch(() => {})
    }
    setCopiedPkg(name)
    if (typeof window !== 'undefined') {
      window.setTimeout(() => setCopiedPkg((curr) => (curr === name ? null : curr)), 1600)
    }
  }

  return (
    <section
      className="no996-ext-settings"
      data-no996-extensions-settings=""
      aria-labelledby="no996-ext-settings-title"
      style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '4px 0 24px', color: 'var(--dsw-alias-label-primary)' }}
    >
      <ExtensionsHeader
        loading={loading}
        canRefresh={hasLoader}
        onRefresh={() => void refresh()}
      />

      <ExtensionsIntroCard
        openOfficialPlugins={openOfficialPlugins}
        openOfficialModels={openOfficialModels}
      />

      {error ? <ExtensionsErrorAlert error={error} /> : null}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: '4px 0 2px', fontSize: 13.5, fontWeight: 600 }}>{EXTENSIONS_COPY.preinstalledHeading}</h3>
        {PREINSTALLED_PLUGINS_META.map((item) => (
          <PreinstalledPluginRow
            key={item.name}
            item={item}
            live={byName.get(item.name)}
            loading={loading}
            hasLoader={hasLoader}
            bundleCount={bundles.length}
            onOpenPanel={openPanel}
          />
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3 style={{ margin: '6px 0 2px', fontSize: 13.5, fontWeight: 600 }}>{EXTENSIONS_COPY.optionalHeading}</h3>
        {OPTIONAL_PLUGINS_META.map((item) => (
          <OptionalPluginRow
            key={item.name}
            item={item}
            live={byName.get(item.name)}
            copied={copiedPkg === item.name}
            onCopy={copyName}
          />
        ))}
      </div>

      {userBundles.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 style={{ margin: '6px 0 2px', fontSize: 13.5, fontWeight: 600 }}>{EXTENSIONS_COPY.userHeading}</h3>
          {userBundles.map((bundle) => (
            <UserInstalledBundleRow key={bundle.name} bundle={bundle} />
          ))}
        </div>
      ) : null}
    </section>
  )
}
