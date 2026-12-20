/**
 * Embeddable studio module for @no996/workbench-brand.
 *
 * Public integration entry:
 *   import { STUDIO_PAGES, StudioHost } from '<...>/studios/index.ts'
 *   <StudioHost pageId={selectedPageId} context={studioContext} actions={studioActions} />
 *
 * Pure contracts and helpers are re-exported for hosts, panels and tests.
 */
export {
  STUDIO_PAGES,
  STUDIO_PAGE_IDS,
  READY_STUDIO_PAGE_IDS,
  STUDIO_PAGE_COUNT,
  STUDIO_GROUPS,
  findStudioPage,
  getStudioPage,
  pagesForGroup,
  isStudioPageReady,
} from './pages.ts'
export {
  CONTENT_CREATION_PRESET,
  STUDIO_METHODS,
  getStudioMethodConfig,
  secondaryOptionLabel,
} from './presets.ts'
export * from './model.ts'
export * from './execution.ts'
export * from './draftStore.ts'
export * from './clipboard.ts'
export { STUDIOS_CSS, useStudioStyle } from './useStudioStyle.ts'
export { StudioHost, StudioDirectory, StudioMissing } from './StudioHost.tsx'
export { StudioFrame, type StudioFrameProps } from './StudioFrame.tsx'
export { StudioPlaceholder } from './StudioPlaceholder.tsx'
export { StudioPage, type StudioEditorProps } from './StudioPage.tsx'
export { StudioWorkspace, type StudioWorkspaceProps } from './StudioWorkspace.tsx'
export { TitlesStudio } from './TitlesStudio.tsx'
export { MomentsStudio } from './MomentsStudio.tsx'
export { StudioIcon } from './icons.tsx'
export type * from './types.ts'
