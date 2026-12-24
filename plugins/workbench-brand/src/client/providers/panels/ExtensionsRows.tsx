import { CheckCircle2, Copy, Package, Puzzle } from 'lucide-react'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { EXTENSIONS_COPY, type PluginSpecMeta } from './extensions-config.ts'
import {
  optionalRowState,
  pluginVersionLabel,
  preinstalledRowState,
  userBundleStateLabel,
  type BundleStatusLite,
} from './extensions-model.ts'

/** Controlled display row for a managed preinstalled plugin. */
export function PreinstalledPluginRow({
  item,
  live,
  loading,
  hasLoader,
  bundleCount,
  onOpenPanel,
}: {
  item: PluginSpecMeta
  live?: BundleStatusLite
  loading: boolean
  hasLoader: boolean
  bundleCount: number
  onOpenPanel?: (panelId: string) => void
}) {
  const { stateLabel, active } = preinstalledRowState(live, loading, hasLoader, bundleCount)
  return (
    <div
      data-ext-plugin-row={item.name}
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '11px 13px',
        borderRadius: 12, border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
      }}
    >
      <span style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 34, height: 34, borderRadius: 9,
        background: active ? 'color-mix(in srgb, #10b981 12%, transparent)' : 'var(--dsw-alias-bg-layer-2)',
        color: active ? '#059669' : 'var(--dsw-alias-label-secondary)',
        flex: '0 0 34px',
      }}>
        {active ? <CheckCircle2 size={16} strokeWidth={1.9} /> : <Package size={16} strokeWidth={1.75} />}
      </span>
      <div style={{ flex: '1 1 auto', minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 13.5 }}>{item.title}</strong>
          <code style={{ fontSize: 11, color: 'var(--dsw-alias-label-secondary)' }}>
            {pluginVersionLabel(item.name, live?.version)}
          </code>
        </div>
        <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--dsw-alias-label-secondary)', lineHeight: 1.45 }}>
          {item.summary}
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '0 0 auto' }}>
        <span style={{
          padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600,
          background: active ? 'color-mix(in srgb, #10b981 14%, transparent)' : 'var(--dsw-alias-bg-layer-2)',
          color: active ? '#059669' : 'var(--dsw-alias-label-secondary)',
        }}>
          {stateLabel}
        </span>
        {item.panelId && onOpenPanel && active ? (
          <Pressable
            onClick={() => onOpenPanel(item.panelId!)}
            style={{
              height: 26, padding: '0 9px', borderRadius: 7,
              border: '1px solid var(--dsw-alias-border-l1)',
              background: 'transparent', color: 'var(--dsw-alias-label-primary)',
              fontSize: 11.5, cursor: 'pointer',
            }}
          >
            {EXTENSIONS_COPY.openPanel}
          </Pressable>
        ) : null}
      </div>
    </div>
  )
}

/** Controlled display row for an optional (not preinstalled) plugin. */
export function OptionalPluginRow({
  item,
  live,
  copied,
  onCopy,
}: {
  item: PluginSpecMeta
  live?: BundleStatusLite
  copied: boolean
  onCopy: (name: string) => void
}) {
  return (
    <div
      data-ext-optional-row={item.name}
      style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '11px 13px',
        borderRadius: 12, border: '1px dashed var(--dsw-alias-border-l1)',
        background: 'transparent',
      }}
    >
      <span style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 34, height: 34, borderRadius: 9,
        background: 'var(--dsw-alias-bg-layer-2)',
        color: 'var(--dsw-alias-label-secondary)',
        flex: '0 0 34px',
      }}>
        <Puzzle size={16} strokeWidth={1.75} />
      </span>
      <div style={{ flex: '1 1 auto', minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 13.5 }}>{item.title}</strong>
          <code style={{ fontSize: 11, color: 'var(--dsw-alias-label-secondary)' }}>{item.name}</code>
        </div>
        <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--dsw-alias-label-secondary)' }}>
          {item.summary}
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '0 0 auto' }}>
        <span style={{ fontSize: 11, color: 'var(--dsw-alias-label-secondary)' }}>
          {optionalRowState(live)}
        </span>
        <Pressable
          onClick={() => onCopy(item.name)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, height: 26, padding: '0 9px',
            borderRadius: 7, border: '1px solid var(--dsw-alias-border-l1)',
            background: 'transparent', color: 'var(--dsw-alias-label-primary)',
            fontSize: 11.5, cursor: 'pointer',
          }}
        >
          <Copy size={12} />
          <span>{copied ? EXTENSIONS_COPY.copyDone : EXTENSIONS_COPY.copyIdle}</span>
        </Pressable>
      </div>
    </div>
  )
}

/** Controlled display row for an extra bundle installed by the user. */
export function UserInstalledBundleRow({ bundle }: { bundle: BundleStatusLite }) {
  return (
    <div
      data-ext-user-row={bundle.name}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
        padding: '9px 12px', borderRadius: 10,
        border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-1)',
        fontSize: 12.5,
      }}
    >
      <code>{pluginVersionLabel(bundle.name, bundle.version)}</code>
      <span style={{ fontSize: 11, color: bundle.enabled ? '#059669' : 'var(--dsw-alias-label-secondary)' }}>
        {userBundleStateLabel(bundle.enabled)}
      </span>
    </div>
  )
}
