/**
 * Shared workbench-ui style bootstrap for the Stage3 workspace.
 * Keeps the shared sheet before plugin sheets so equal-specificity legacy
 * rules preserve their cascade while shared `.wb-*` controls stay styled.
 */
import { acquireSharedStyle } from '../../../../../shared/workbench-ui/client/ui.tsx'
import groupSharedCss from './group.shared-controls.css'

export { groupSharedCss }

export function acquireStage3SharedStyle(): () => void {
  const releaseShared = acquireSharedStyle()
  const sharedStyle = document.querySelector<HTMLStyleElement>('style[data-workbench-ui-shared]')
  const brandStyle = document.querySelector<HTMLStyleElement>('style[data-no996-brand]')
  if (sharedStyle && brandStyle && typeof Node !== 'undefined'
    && (brandStyle.compareDocumentPosition(sharedStyle) & Node.DOCUMENT_POSITION_FOLLOWING)) {
    // The shared sheet must precede plugin sheets so existing stage3 classes
    // keep their equal-specificity cascade while shared controls still style
    // themselves through .wb-* rules.
    sharedStyle.after(brandStyle)
  }
  return releaseShared
}
