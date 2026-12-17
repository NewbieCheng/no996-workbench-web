import { useCallback, useEffect, useRef, useState } from 'react'
import { TeamSnapshotSchema, type TeamSnapshot } from '../../../shared/team-contract.ts'
import type { LocalWorkbenchClient } from '../../services/local-workbench/client.ts'
import { teamErrorText } from './mission-model.ts'

export const TEAM_POLL_INTERVAL_MS = 4000

export interface TeamSnapshotView {
  snapshot: TeamSnapshot | null
  loading: boolean
  refreshing: boolean
  error: string | null
  stale: boolean
  updatedAt: number | null
}

interface InternalState extends TeamSnapshotView {
  forConversation: string | null
}

const IDLE: TeamSnapshotView = {
  snapshot: null,
  loading: false,
  refreshing: false,
  error: null,
  stale: false,
  updatedAt: null,
}

/**
 * 单客户端的团队快照轮询：
 * - 只在页面可见时每 4s 取一次；切会话/卸载立刻清 timer、abort 在途请求并忽略旧代次；
 * - 失败保留最后一份有效数据并标 stale，不清空已有视图；
 * - 刷新不阻塞已有数据，也不自动重发任何写操作。
 */
export function useTeamSnapshot(
  client: LocalWorkbenchClient,
  conversationId: string | null,
): TeamSnapshotView & { refresh: () => void } {
  const [state, setState] = useState<InternalState>({ ...IDLE, forConversation: null })
  const refreshRef = useRef<() => void>(() => {})

  useEffect(() => {
    let disposed = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let controller: AbortController | null = null
    let inFlight = false
    let requestSeq = 0

    const clearTimer = (): void => {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
    }

    if (!conversationId) {
      setState({ ...IDLE, forConversation: null })
      refreshRef.current = () => {}
      return
    }

    setState({ ...IDLE, loading: true, refreshing: true, forConversation: conversationId })

    const schedule = (): void => {
      clearTimer()
      if (disposed || document.visibilityState === 'hidden') return
      timer = setTimeout(() => {
        timer = null
        void poll()
      }, TEAM_POLL_INTERVAL_MS)
    }

    async function run(manual: boolean): Promise<void> {
      if (disposed) return
      if (inFlight) {
        if (!manual) return
        controller?.abort()
      }
      const current = new AbortController()
      controller = current
      const seq = ++requestSeq
      inFlight = true
      setState((prev) =>
        prev.forConversation === conversationId
          ? { ...prev, loading: prev.snapshot === null && prev.updatedAt === null, refreshing: true }
          : prev,
      )
      try {
        const parsed = await client.postDomain(
          '/team/snapshot',
          { conversationId },
          TeamSnapshotSchema,
          current.signal,
        )
        // tsconfig.app 未开 strictNullChecks 时 Zod 会把 .nullable() 推断为可选字段；
        // 运行时已由 TeamSnapshotSchema 严格校验，这里对齐手写契约类型供页面使用。
        const snap = parsed as unknown as TeamSnapshot
        if (disposed || seq !== requestSeq || current.signal.aborted) return
        if (snap.scope.conversationId !== null && snap.scope.conversationId !== conversationId) {
          setState((prev) =>
            prev.forConversation === conversationId
              ? {
                  ...prev,
                  loading: false,
                  refreshing: false,
                  stale: prev.snapshot !== null,
                  error: '团队快照与当前会话不一致，已忽略本次响应。',
                }
              : prev,
          )
          return
        }
        setState({
          snapshot: snap,
          loading: false,
          refreshing: false,
          error: null,
          stale: false,
          updatedAt: Date.now(),
          forConversation: conversationId,
        })
      } catch (error) {
        if (disposed || seq !== requestSeq || current.signal.aborted) return
        setState((prev) =>
          prev.forConversation === conversationId
            ? {
                ...prev,
                loading: false,
                refreshing: false,
                error: teamErrorText(error, '读取团队快照失败，请稍后重试。'),
                stale: prev.snapshot !== null,
              }
            : prev,
        )
      } finally {
        if (seq === requestSeq) {
          inFlight = false
          if (controller === current) controller = null
        }
      }
    }

    async function poll(): Promise<void> {
      if (disposed) return
      if (inFlight) {
        schedule()
        return
      }
      await run(false)
      schedule()
    }

    function onVisibility(): void {
      if (disposed) return
      if (document.visibilityState === 'hidden') {
        clearTimer()
        return
      }
      clearTimer()
      void poll()
    }

    refreshRef.current = () => {
      if (disposed) return
      clearTimer()
      void run(true).then(() => {
        schedule()
      })
    }

    document.addEventListener('visibilitychange', onVisibility)
    void run(false).then(() => {
      schedule()
    })

    return () => {
      disposed = true
      clearTimer()
      controller?.abort()
      controller = null
      document.removeEventListener('visibilitychange', onVisibility)
      refreshRef.current = () => {}
    }
  }, [client, conversationId])

  const refresh = useCallback(() => {
    refreshRef.current()
  }, [])

  if (!conversationId || state.forConversation !== conversationId) {
    return { ...IDLE, loading: conversationId !== null, refresh }
  }
  return {
    snapshot: state.snapshot,
    loading: state.loading,
    refreshing: state.refreshing,
    error: state.error,
    stale: state.stale,
    updatedAt: state.updatedAt,
    refresh,
  }
}
