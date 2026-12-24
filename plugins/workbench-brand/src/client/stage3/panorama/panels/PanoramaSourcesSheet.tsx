import { Database, ExternalLink } from 'lucide-react'
import { Button, Chip, SideSheet } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { SourceConnectionItem } from '../../orchestration/types.ts'

export interface PanoramaSourcesSheetProps {
  readonly open: boolean
  readonly onClose: () => void
  readonly sources: readonly SourceConnectionItem[]
  readonly onOpenPanel?: (panelId: string) => void
}

export function PanoramaSourcesSheet({ open, onClose, sources, onOpenPanel }: PanoramaSourcesSheetProps) {
  return (
    <SideSheet open={open} onClose={onClose} title="资料与连接" width={400}>
      <div className="no996-pano__sourceList">
        {sources.map((src) => (
          <div key={src.id} className="no996-pano__sourceRow">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 }}>
                <Database size={13} />
                {src.name}
              </span>
              <span style={{ fontSize: 11.5, color: 'var(--wb-fg-2)' }}>{src.detail}</span>
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flex: 'none' }}>
              <Chip tone={src.connected ? 'ok' : 'warn'}>{src.connected ? '已连接' : '未连接'}</Chip>
              {src.panelId && onOpenPanel ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<ExternalLink size={13} />}
                  onClick={() => { onClose(); onOpenPanel(src.panelId!) }}
                  aria-label={`打开${src.name}`}
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </SideSheet>
  )
}
