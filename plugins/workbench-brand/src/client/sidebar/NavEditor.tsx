/**
 * Sidebar preference editor shared by the official settings section
 * (embedded) and the sidebar-blank context-menu dialog (modal).
 *
 * Changes stay in a draft until 「完成」. A failed save keeps the draft and
 * the previously committed layout; 「取消」 discards the draft. The editor
 * only manages brand-owned catalog entries; official and sibling panels keep
 * their own registrations.
 *
 * Composition facade: draft logic lives in `nav-editor/NavEditorPanel.tsx`,
 * controlled sections in sibling files, and pure rules in `editor-model.ts`.
 */
import type { NavController } from './nav-controller.ts'
import { useNavSnapshot } from './nav-editor/use-nav-snapshot.ts'
import { NavEditorPanel } from './nav-editor/NavEditorPanel.tsx'
import { NavEditorModal } from './nav-editor/NavEditorModal.tsx'

export type { NavEditorProps } from './nav-editor/NavEditorPanel.tsx'
export { NavEditorPanel as NavEditor } from './nav-editor/NavEditorPanel.tsx'
export { NavEditorModal } from './nav-editor/NavEditorModal.tsx'
export { useNavSnapshot } from './nav-editor/use-nav-snapshot.ts'

/** `shell.overlay` occupant: renders the modal only while the nav store says it is open. */
export function NavEditorOverlay({ nav }: { nav: NavController }) {
  const snapshot = useNavSnapshot(nav)
  if (!snapshot.modalOpen) return null
  return <NavEditorModal nav={nav} />
}

/** Official settings section occupant (`settings.section`), same editor embedded. */
export function SidebarSettingsSection({ nav }: { nav: NavController }) {
  return (
    <section className="no996-nav-settings" data-no996-sidebar-settings="" aria-label="自定义侧栏">
      <NavEditorPanel nav={nav} mode="embedded" />
    </section>
  )
}
