import type { ComponentType, ReactNode } from 'react'
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { TeamArchitecture } from '../../../../../../shared/team-architectures.ts'
import { TEAM_ARCHITECTURES } from '../../../../../../shared/team-architectures.ts'
import type { ResolvedAgent } from '../agentRouting.ts'
import type { Stage3RunState } from '../Stage3ComposerHost.tsx'
import { DemoBar, type DemoBarProps } from './DemoBar.tsx'
import { ComposerRecipient } from './ComposerRecipient.tsx'
import type { Stage3Mode } from './config.ts'
import type { Stage3HomeProps } from './types.ts'

export interface HomeFooterProps {
  readonly demoEnabled: boolean
  readonly demoBar: DemoBarProps
  readonly composerResolved: ResolvedAgent | null | undefined
  readonly mode: Stage3Mode
  readonly starting: boolean
  readonly plan: TeamArchitecture
  readonly retainedComposer: SessionReference | null
  readonly SessionProvider?: ComponentType<{ readonly session?: SessionReference; readonly children?: ReactNode }>
  readonly renderSlot?: Stage3HomeProps['renderSlot']
  readonly activeComposerKey: string
  readonly root: string
  readonly composerPreviewOpen: boolean
  readonly recipient?: ReturnType<typeof import('./model.ts').resolveComposerRecipient>
  readonly onClearActiveComposer: () => void
  readonly onOpenMain: () => void
  readonly onDemoPromptSubmitted: () => void
  readonly onRunStateChange: (state: Stage3RunState) => void
}

/**
 * Bottom HUD: demo controls, active-mention chip, run bar and the single
 * official floating composer slot (or its fallback button). Never adds a
 * second input box or a custom chat surface.
 */
export function HomeFooter({
  demoEnabled,
  demoBar,
  composerResolved,
  mode,
  starting,
  plan,
  retainedComposer,
  SessionProvider,
  renderSlot,
  activeComposerKey,
  root,
  composerPreviewOpen,
  recipient,
  onClearActiveComposer,
  onOpenMain,
  onDemoPromptSubmitted,
  onRunStateChange,
}: HomeFooterProps) {
  return (
    <footer className="no996-s3__hud">
      {demoEnabled ? <DemoBar {...demoBar} /> : null}
      {recipient || (composerResolved?.isContinuable && mode !== 'team') ? (
        <div className="no996-s3__hudMeta">
          {recipient ? <ComposerRecipient recipient={recipient} /> : null}
          {composerResolved?.isContinuable && mode !== 'team' ? (
          <div className="no996-s3__mentionBar" role="status" aria-label="当前直连智能体">
            <span className="no996-s3__mentionChip" style={{ cursor: 'default' }}>
              <span className="no996-s3__mentionDot" aria-hidden="true" />
              <span>当前直连：{composerResolved.displayLabel}</span>
            </span>
            <Pressable
              className="no996-s3__mentionChip"
              onClick={onClearActiveComposer}
            >
              切回团队主管
            </Pressable>
          </div>
          ) : null}
        </div>
      ) : null}
      {starting ? (
        <div className="no996-runBar is-running" role="status" aria-live="polite" style={{ margin: 0, width: 'min(640px, 100%)', boxSizing: 'border-box' }}>
          <div className="no996-runBar__main">
            <span className="no996-runBar__text">正在按「{TEAM_ARCHITECTURES[plan].name}」准备并执行…</span>
          </div>
          <div className="no996-runBar__actions">
            <Pressable className="no996-runBar__btn" onClick={() => onOpenMain()}>展开过程</Pressable>
          </div>
        </div>
      ) : null}
      {retainedComposer && SessionProvider && renderSlot ? (
        <div
          className="no996-s3__nativeComposer"
          data-stage3-native-composer=""
          data-stage3-compact-preview={composerPreviewOpen ? 'true' : undefined}
        >
          <SessionProvider key={activeComposerKey || root || 'lead'} session={retainedComposer}>
            {renderSlot('no996.stage3.composer', {
              showTranscript: false,
              previewOpen: composerPreviewOpen,
              onPromptSubmitted: () => {
                if (demoEnabled) onDemoPromptSubmitted()
              },
              onRunStateChange,
            })}
          </SessionProvider>
        </div>
      ) : (
        <Pressable
          className="no996-s3__nativeComposerFallback"
          onClick={() => onOpenMain()}
        >
          {root ? '打开官方对话' : '选择已有工作群'}
        </Pressable>
      )}
    </footer>
  )
}
