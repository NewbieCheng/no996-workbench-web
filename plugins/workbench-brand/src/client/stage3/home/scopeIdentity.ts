import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ScopeIdentityGate,
  resolveScopeIdentity,
  type ScopeIdentity,
  type VerifiedSpaceIdentity,
} from '../../../../../../shared/scope-identity.ts'

interface WorkspaceListSource {
  getSnapshot?: () => {
    readonly items?: readonly {
      readonly workspaceId?: string
      readonly title?: string
      readonly sessionIds?: readonly string[]
    }[]
  }
  subscribe?: (listener: () => void) => () => void
}

export interface WorkbenchWorkspacesService {
  readonly list?: WorkspaceListSource
}

export function readNativeWorkspace(
  service: WorkbenchWorkspacesService | null | undefined,
  rootSessionId: string,
): { workspaceId: string; title: string } | null {
  if (!rootSessionId) return null
  try {
    const items = service?.list?.getSnapshot?.().items ?? []
    const row = items.find((item) => Array.isArray(item.sessionIds) && item.sessionIds.includes(rootSessionId))
    if (!row || typeof row.workspaceId !== 'string' || row.workspaceId.trim() === '') return null
    return { workspaceId: row.workspaceId, title: typeof row.title === 'string' ? row.title : row.workspaceId }
  } catch {
    return null
  }
}

/**
 * Join only verified identities. The native Workspace is derived from the
 * current official root session's membership; without a confirmed membership
 * it stays "未选文件工作区" instead of guessing the first or most recent row.
 */
export function useScopeIdentity(input: {
  readonly spaceId?: string | null
  readonly spaceLabel?: string | null
  readonly hostOrigin?: string | null
  readonly rootSessionId: string
  readonly workspaces?: WorkbenchWorkspacesService | null
  readonly project?: { readonly projectId: string; readonly name: string } | null
}): ScopeIdentity {
  const list = input.workspaces?.list
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!list?.subscribe) return undefined
    return list.subscribe(() => setRevision((value) => value + 1))
  }, [list])
  const nativeWorkspace = useMemo(
    () => readNativeWorkspace(input.workspaces, input.rootSessionId),
    [input.workspaces, input.rootSessionId, revision],
  )
  const gateRef = useRef<{ origin: string | null; gate: ScopeIdentityGate } | null>(null)
  return useMemo(() => {
    const origin = typeof input.hostOrigin === 'string' ? input.hostOrigin : null
    if (gateRef.current === null || gateRef.current.origin !== origin) {
      gateRef.current = { origin, gate: new ScopeIdentityGate(origin) }
    }
    const gate = gateRef.current.gate
    const epoch = gate.begin()
    const candidate = {
      space: input.spaceId ? { spaceId: input.spaceId, label: input.spaceLabel ?? input.spaceId } : null,
      nativeWorkspace,
      project: input.project ?? null,
    }
    return gate.commit(epoch, candidate)
      ?? resolveScopeIdentity({ ...candidate, hostOrigin: input.hostOrigin })
  }, [input.hostOrigin, input.spaceId, input.spaceLabel, nativeWorkspace, input.project])
}

export function verifiedSpaceIdentity(identity: ScopeIdentity): VerifiedSpaceIdentity | null {
  return identity.verified ? identity.space : null
}
