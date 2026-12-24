/**
 * Unified `创作 | 历史` view switcher and history panel shared by the restored
 * studio pages. Persistence is injected by StudioPanel through the Host-owned
 * `studioStorage` adapter; state and pure model helpers live under `./history/`
 * while this entry keeps the stable exports.
 * Without an adapter (SSR/preview) entries stay in the current render's memory
 * and the panel states that durable storage is not connected.
 */
import historyCss from './history.css'
import { HistoryWorkspace } from './history/workspace.tsx'
import type { StudioHistoryViewProps } from './history/model.ts'

export {
  STUDIO_HISTORY_DEFAULT_MAX,
  studioHistoryKey,
  type StudioHistoryController,
  type StudioHistoryEntry,
  type StudioHistoryOptions,
  type StudioHistoryStatus,
  type StudioHistoryViewProps,
  type StudioViewMode,
} from './history/model.ts'
export { useStudioHistory } from './history/use-studio-history.ts'
export { useStudioDeliveryHistoryFocus } from './history/use-delivery-focus.ts'
export { StudioViewCompactSelect, StudioViewSwitch } from './history/view-switch.tsx'

function historyCssText(): string {
  return typeof historyCss === 'string'
    ? historyCss
    : String((historyCss as { default?: string } | undefined)?.default ?? '')
}

/** Unified full-page History panel rendered inside `<RestoredBody>`. */
export function StudioHistoryView<T>(props: StudioHistoryViewProps<T>) {
  return <HistoryWorkspace<T> {...props} cssText={historyCssText()} />
}
