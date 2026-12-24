import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getProviderOverview,
  type ProviderOverview,
} from '../../stage3/providers-api.ts'

/**
 * Loads the official read-only provider snapshot with abort/staleness guards.
 * An injected snapshot (isolated embedding / SSR) bypasses network reads.
 */
export function useProviderOverview(snapshot?: ProviderOverview | null) {
  const injected = snapshot !== undefined
  const [overview, setOverview] = useState<ProviderOverview | null>(injected ? (snapshot ?? null) : null)
  const [loading, setLoading] = useState(!injected)
  const [error, setError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const sequence = useRef(0)

  useEffect(() => {
    if (injected) return undefined
    const current = ++sequence.current
    const controller = new AbortController()
    let alive = true
    setLoading(true)
    setError(null)
    void getProviderOverview(controller.signal)
      .then((next) => {
        if (!alive || current !== sequence.current) return
        setOverview(next)
      })
      .catch((loadError) => {
        if (!alive || current !== sequence.current) return
        setOverview(null)
        // Transport errors are already sanitized by the read-only adapter.
        setError(loadError instanceof Error ? loadError.message.slice(0, 160) : '读取官方模型状态失败')
      })
      .finally(() => {
        if (alive && current === sequence.current) setLoading(false)
      })
    return () => {
      alive = false
      controller.abort()
    }
  }, [refreshKey, injected])

  const refresh = useCallback(() => {
    if (injected) return
    setRefreshKey((value) => value + 1)
  }, [injected])

  return { overview, loading, error, refresh }
}
