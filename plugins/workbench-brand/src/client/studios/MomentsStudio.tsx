/** 朋友圈运营：the second content-creation sample; shares the same preset and editor. */
import { StudioPage } from './StudioPage.tsx'
import type { StudioPageProps } from './types.ts'

export function MomentsStudio(props: StudioPageProps) {
  return <StudioPage pageId="moments" {...props} />
}
