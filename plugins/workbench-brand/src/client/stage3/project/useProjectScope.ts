import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ProjectApiError,
  listProjects,
  projectPointerKey,
  readProject,
  type ProjectView,
} from './api.ts'

function readPointer(spaceId: string | null | undefined): string | null {
  if (!spaceId) return null
  try { return sessionStorage.getItem(projectPointerKey(spaceId)) } catch { return null }
}

function writePointer(spaceId: string | null | undefined, projectId: string | null): void {
  if (!spaceId) return
  try {
    if (projectId) sessionStorage.setItem(projectPointerKey(spaceId), projectId)
    else sessionStorage.removeItem(projectPointerKey(spaceId))
  } catch { /* pointer is optional; Host remains authoritative */ }
}

export interface ProjectScopeState {
  readonly projects: readonly ProjectView[]
  readonly project: ProjectView | null
  readonly loading: boolean
  /** The current space's pointer has been checked at least once. */
  readonly resolved: boolean
  /** The space that was actually checked; differs while a new space is loading. */
  readonly resolvedSpaceId: string | null
  readonly error: string
  readonly reload: () => Promise<void>
  readonly choose: (project: ProjectView) => void
  readonly clear: () => void
  readonly accept: (project: ProjectView) => void
}

/**
 * Cache only a project pointer for this tab. Every mount re-reads the Host's
 * verified project record; no path, permission or project data is persisted here.
 */
export function useProjectScope(spaceId: string | null | undefined): ProjectScopeState {
  const [projects, setProjects] = useState<readonly ProjectView[]>([])
  const [project, setProject] = useState<ProjectView | null>(null)
  const [loading, setLoading] = useState(false)
  const [resolved, setResolved] = useState(false)
  const [resolvedSpaceId, setResolvedSpaceId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const generation = useRef(0)

  const reload = useCallback(async () => {
    if (!spaceId) {
      setResolved(true)
      setResolvedSpaceId(null)
      return
    }
    const own = ++generation.current
    setLoading(true)
    setResolved(false)
    setError('')
    try {
      const rows = await listProjects()
      if (generation.current !== own) return
      setProjects(rows)
      const pointer = readPointer(spaceId)
      if (pointer) {
        const listed = rows.find((row) => row.projectId === pointer)
        if (listed) {
          try {
            const verified = await readProject(pointer)
            if (generation.current === own) setProject(verified)
          } catch (cause) {
            if (generation.current === own && cause instanceof ProjectApiError && cause.status === 404) {
              writePointer(spaceId, null)
              setProject(null)
            } else if (generation.current === own) {
              setError(cause instanceof Error ? cause.message : '读取项目状态失败')
            }
          }
        } else {
          writePointer(spaceId, null)
          setProject(null)
        }
      }
    } catch (cause) {
      if (generation.current === own) setError(cause instanceof Error ? cause.message : '读取项目列表失败')
    } finally {
      if (generation.current === own) {
        setLoading(false)
        setResolved(true)
        setResolvedSpaceId(spaceId)
      }
    }
  }, [spaceId])

  useEffect(() => {
    setProjects([])
    setProject(null)
    setResolved(false)
    setResolvedSpaceId(null)
    setError('')
    void reload()
    return () => { generation.current += 1 }
  }, [reload])

  const accept = useCallback((next: ProjectView) => {
    writePointer(spaceId, next.projectId)
    setProject(next)
    setProjects((rows) => rows.some((row) => row.projectId === next.projectId)
      ? rows.map((row) => row.projectId === next.projectId ? next : row)
      : [...rows, next])
  }, [spaceId])
  const choose = accept
  const clear = useCallback(() => {
    writePointer(spaceId, null)
    setProject(null)
  }, [spaceId])

  return { projects, project, loading, resolved, resolvedSpaceId, error, reload, choose, clear, accept }
}
