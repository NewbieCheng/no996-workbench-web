/**
 * Native `conversation.input.dock` entry for Stage3's compact bottom composer.
 *
 * Uses the exact same slot, width, backdrop, stroke, radius, and surface tokens
 * as DSH's official `TodoDock` (`--dsw-specific-menu`, `--dsw-elevation-panel`,
 * `--dsw-alias-border-l1`, `--dsw-radius-lg`), so it integrates seamlessly with
 * the composer card directly beneath it across every theme.
 */
import { useEffect, useSyncExternalStore } from 'react'
import { ChevronDown, ChevronUp, Loader2, Maximize2, PanelRight, X } from 'lucide-react'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import { acquireSharedStyle, Pressable } from '../../../../../shared/workbench-ui/client/ui.tsx'
import { getStage3ComposerDock, subscribeStage3ComposerDock } from './composerDockBridge.ts'

export type Stage3NativeDockEntryProps = PropsRuntime<'conversation.input.dock'>

export function Stage3NativeDockEntry({ sessionId }: Stage3NativeDockEntryProps) {
  useEffect(() => {
    const releaseShared = acquireSharedStyle()
    const sharedStyle = document.querySelector<HTMLStyleElement>('style[data-workbench-ui-shared]')
    const brandStyle = document.querySelector<HTMLStyleElement>('style[data-no996-brand]')
    if (sharedStyle && brandStyle && typeof Node !== 'undefined'
      && (brandStyle.compareDocumentPosition(sharedStyle) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      sharedStyle.after(brandStyle)
    }
    return releaseShared
  }, [])

  const snap = useSyncExternalStore(
    subscribeStage3ComposerDock,
    getStage3ComposerDock,
    getStage3ComposerDock,
  )

  if (!snap || snap.sessionId !== sessionId) return null
  if (snap.phase === 'idle' && !snap.previewOpen) return null

  const running = snap.phase === 'running'
  const statusText = snap.label || (
    running
      ? '正在处理中…'
      : snap.phase === 'done'
        ? '本轮执行完成'
        : snap.phase === 'error'
          ? '执行异常，展开查看详情'
          : '对话记录预览'
  )

  return (
    <div
      className={`no996-s3-nativeDock is-${snap.phase}`}
      data-stage3-native-dock=""
      data-stage3-run-phase={snap.phase}
      role="status"
      aria-live="polite"
    >
      <Pressable
        className="no996-s3-nativeDock__toggle"
        onClick={() => snap.onTogglePreview?.()}
        aria-expanded={snap.previewOpen}
        title={snap.previewOpen ? '收起对话记录' : '展开上方对话记录'}
      >
        <span className="no996-s3-nativeDock__lead" aria-hidden="true">
          {running ? (
            <Loader2 size={14} strokeWidth={2} className="no996-s3-nativeDock__spin" />
          ) : (
            <span className={`no996-s3-nativeDock__dot is-${snap.phase}`} />
          )}
        </span>
        <span className="no996-s3-nativeDock__text">{statusText}</span>
        {running && snap.elapsedSec > 0 ? (
          <span className="no996-s3-nativeDock__meta">{snap.elapsedSec}s</span>
        ) : null}
        <span className="no996-s3-nativeDock__chevron" aria-hidden="true">
          {snap.previewOpen ? <ChevronDown size={14} strokeWidth={1.9} /> : <ChevronUp size={14} strokeWidth={1.9} />}
        </span>
      </Pressable>
      <div className="no996-s3-nativeDock__actions">
        <Pressable
          className="no996-s3-nativeDock__iconBtn"
          onClick={() => snap.onOpenDock?.()}
          title="在右侧分屏展开"
          aria-label="在右侧分屏展开"
        >
          <PanelRight size={13} strokeWidth={1.85} aria-hidden="true" />
        </Pressable>
        <Pressable
          className="no996-s3-nativeDock__iconBtn"
          onClick={() => snap.onOpenFloat?.()}
          title="在悬浮窗展开"
          aria-label="在悬浮窗展开"
        >
          <Maximize2 size={12} strokeWidth={1.85} aria-hidden="true" />
        </Pressable>
        {snap.phase !== 'running' ? (
          <Pressable
            className="no996-s3-nativeDock__iconBtn"
            onClick={() => snap.onDismiss?.()}
            title="收起提示"
            aria-label="收起提示"
          >
            <X size={13} strokeWidth={1.9} aria-hidden="true" />
          </Pressable>
        ) : null}
      </div>
    </div>
  )
}
