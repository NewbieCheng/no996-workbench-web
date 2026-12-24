import { ExternalLink, Puzzle, RefreshCw } from 'lucide-react'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { EXTENSIONS_COPY } from './extensions-config.ts'

/** Header + read-only refresh action for the extensions settings section. */
export function ExtensionsHeader({
  loading,
  canRefresh,
  onRefresh,
}: {
  loading: boolean
  canRefresh: boolean
  onRefresh: () => void
}) {
  return (
    <header style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
      <div>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--dsw-alias-label-secondary)', marginBottom: 4 }}>
          {EXTENSIONS_COPY.eyebrow}
        </div>
        <h2 id="no996-ext-settings-title" style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>
          {EXTENSIONS_COPY.title}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary)' }}>
          {EXTENSIONS_COPY.description}
        </p>
      </div>
      <Pressable
        onClick={onRefresh}
        disabled={loading || !canRefresh}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 12px',
          borderRadius: 8, border: '1px solid var(--dsw-alias-border-l1)',
          background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-primary)',
          fontSize: 12.5, fontWeight: 500, cursor: loading ? 'wait' : 'pointer', flex: '0 0 auto',
        }}
      >
        <RefreshCw size={13} strokeWidth={1.9} />
        <span>{loading ? EXTENSIONS_COPY.refreshBusy : EXTENSIONS_COPY.refreshIdle}</span>
      </Pressable>
    </header>
  )
}

/** Intro strip plus official settings/navigation entry points. */
export function ExtensionsIntroCard({
  openOfficialPlugins,
  openOfficialModels,
}: {
  openOfficialPlugins?: () => void
  openOfficialModels?: () => void
}) {
  return (
    <div style={{
      display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: '12px 14px',
      borderRadius: 12, border: '1px solid var(--dsw-alias-border-l1)',
      background: 'var(--dsw-alias-bg-layer-1)',
    }}>
      <span style={{ fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)', flex: '1 1 240px' }}>
        {EXTENSIONS_COPY.intro}
      </span>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {openOfficialPlugins ? (
          <Pressable
            data-ext-open-plugins=""
            onClick={openOfficialPlugins}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5, height: 30, padding: '0 11px',
              borderRadius: 8, border: '1px solid var(--dsw-alias-brand-primary)',
              background: 'var(--dsw-alias-brand-primary)', color: '#fff',
              fontSize: 12, fontWeight: 600, cursor: 'pointer',
            }}
          >
            <Puzzle size={13} />
            <span>{EXTENSIONS_COPY.openPlugins}</span>
          </Pressable>
        ) : null}
        {openOfficialModels ? (
          <Pressable
            data-ext-open-models=""
            onClick={openOfficialModels}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5, height: 30, padding: '0 11px',
              borderRadius: 8, border: '1px solid var(--dsw-alias-border-l1)',
              background: 'transparent', color: 'var(--dsw-alias-label-primary)',
              fontSize: 12, fontWeight: 600, cursor: 'pointer',
            }}
          >
            <ExternalLink size={13} />
            <span>{EXTENSIONS_COPY.openModels}</span>
          </Pressable>
        ) : null}
      </div>
    </div>
  )
}

export function ExtensionsErrorAlert({ error }: { error: string }) {
  return (
    <div role="alert" style={{
      padding: '10px 12px', borderRadius: 10,
      border: '1px solid color-mix(in srgb, #ef4444 35%, transparent)',
      background: 'color-mix(in srgb, #ef4444 8%, transparent)',
      fontSize: 12.5,
    }}>
      {EXTENSIONS_COPY.errorPrefix}{error}
    </div>
  )
}
