/**
 * Page entry for the four redesigned visual studios: defaults to the shared
 * two-pane shell; the old text-plan workbench is reachable only through an
 * explicitly labelled legacy action and is never mixed into the result pane.
 */
import { useEffect, useState, type ReactNode } from 'react'
import type { StudioActions, StudioContext } from '../../types.ts'
import { acquireSharedStyle, Button } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { useRestoredStyle } from '../shared/restored.tsx'
import restoredCss from '../shared/restored.css'
import visualChatCss from './visual-chat.css'
import visualChatGalleryCss from './visual-chat-gallery.css'
import visualDemoCss from './visual-demo.css'
import { VisualTwoPaneStudio } from './VisualTwoPaneStudio.tsx'
import { useOfficialImageSession, type VisualPageKind } from './useOfficialImageSession.ts'

export interface VisualStudioEntryProps {
  readonly pageId: VisualPageKind
  readonly title: string
  readonly context?: StudioContext
  readonly actions?: StudioActions
  readonly legacy: ReactNode
}

export function VisualStudioEntry({ pageId, title, context, actions, legacy }: VisualStudioEntryProps) {
  const [mode, setMode] = useState<'two-pane' | 'legacy'>('two-pane')
  useEffect(() => acquireSharedStyle(), [])
  useRestoredStyle('visual-chat', `${restoredCss}\n${visualChatCss}\n${visualChatGalleryCss}\n${visualDemoCss}`)
  const session = useOfficialImageSession({ pageId, title, context, actions })

  if (mode === 'legacy') {
    return (
      <div className="no996-restored vc-legacyWrap">
        <div className="vc-legacyExitBar">
          <Button
            type="button"
            variant="secondary"
            data-visual-return-two-pane=""
            onClick={() => setMode('two-pane')}
          >
            ← 返回新版两边式
          </Button>
        </div>
        {legacy}
      </div>
    )
  }

  return (
    <VisualTwoPaneStudio
      pageId={pageId}
      title={title}
      context={context}
      actions={actions}
      session={session}
      onOpenLegacy={() => setMode('legacy')}
    />
  )
}
