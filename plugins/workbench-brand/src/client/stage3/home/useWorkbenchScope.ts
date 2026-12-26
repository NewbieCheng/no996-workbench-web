import { createElement, Fragment, useState, type ReactNode } from 'react'
import { useScopeIdentity } from './scopeIdentity.ts'
import { ProjectDialog } from '../project/ProjectDialog.tsx'
import { useProjectScope } from '../project/useProjectScope.ts'
import projectCss from '../project/project.css'

export function useWorkbenchScope(input: {
  readonly spaceId?: string | null
  readonly spaceLabel?: string | null
  readonly hostOrigin?: string | null
  readonly rootSessionId: string
  readonly workspaces?: Parameters<typeof useScopeIdentity>[0]['workspaces']
  readonly pickDirectory?: () => Promise<string | null>
}): {
  readonly scopeIdentity: ReturnType<typeof useScopeIdentity>
  readonly projectScope: ReturnType<typeof useProjectScope>
  readonly projectDialogOpen: boolean
  readonly setProjectDialogOpen: (open: boolean) => void
  readonly projectLayer: ReactNode
} {
  const projectScope = useProjectScope(input.spaceId)
  const [projectDialogOpen, setProjectDialogOpen] = useState(false)
  const scopeIdentity = useScopeIdentity({
    spaceId: input.spaceId,
    spaceLabel: input.spaceLabel,
    hostOrigin: input.hostOrigin,
    rootSessionId: input.rootSessionId,
    workspaces: input.workspaces,
    project: projectScope.project
      ? { projectId: projectScope.project.projectId, name: projectScope.project.displayName }
      : null,
  })
  const projectLayer = createElement(Fragment, null,
    createElement('style', { key: 'no996-project-style' }, projectCss),
    createElement(ProjectDialog, {
      open: projectDialogOpen,
      projects: projectScope.projects,
      project: projectScope.project,
      pickDirectory: input.pickDirectory,
      onClose: () => setProjectDialogOpen(false),
      onAccepted: projectScope.accept,
      onReload: projectScope.reload,
    }))
  return { scopeIdentity, projectScope, projectDialogOpen, setProjectDialogOpen, projectLayer }
}
