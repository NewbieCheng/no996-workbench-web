/** 爆款标题：the first content-creation sample built on the shared studio editor. */
import { StudioPage } from './StudioPage.tsx'
import type { StudioPageProps } from './types.ts'

export function TitlesStudio(props: StudioPageProps) {
  return <StudioPage pageId="titles" {...props} />
}
