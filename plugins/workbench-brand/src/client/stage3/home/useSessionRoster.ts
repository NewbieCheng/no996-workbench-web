import { useEffect, useState } from 'react'
import { readRootSessions, type SessionSummaryLite } from '../api.ts'

type SessionStatusSource = {
  getSnapshot(): ReadonlyMap<string, { running?: boolean }>
  subscribe(listener: () => void): () => void
}

/** Read-only root session list + running ids, with both external subscriptions released on cleanup. */
export function useSessionRoster(
  sessions: any,
  sessionStatus: SessionStatusSource | undefined,
): { roots: SessionSummaryLite[]; running: string[] } {
  const [roots, setRoots] = useState<SessionSummaryLite[]>([])
  const [running, setRunning] = useState<string[]>([])
  useEffect(() => {
    const sync = () => {
      setRoots(readRootSessions(sessions))
      const rows = sessions?.list?.getSnapshot?.()?.byId ?? {}
      const ids = new Set(Object.keys(rows).filter(id => rows[id]?.running === true))
      sessionStatus?.getSnapshot().forEach((status, id) => {
        if (status.running === true) ids.add(id)
        else if (status.running === false) ids.delete(id)
      })
      setRunning([...ids])
    }
    sync()
    const stopList = sessions?.list?.subscribe?.(sync)
    const stopStatus = sessionStatus?.subscribe?.(sync)
    return () => { stopList?.(); stopStatus?.() }
  }, [sessions, sessionStatus])
  return { roots, running }
}
