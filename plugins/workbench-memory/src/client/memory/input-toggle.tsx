/** Composer input-area per-session memory toggle. The Host pause state is
 * polled on the same 2s visible / 10s hidden cadence and never faked. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { Pressable } from '../../../../../shared/workbench-ui/client/ui'
import { api, describeError, fetchAutoOverview, publishAutoSignal, subscribeAutoSignal } from '../transport'
import { MemoryBrainGlyph } from './glyphs'
export function MemoryInputToggle({ sessionId }: { sessionId?: string }) {
  const [meta, setMeta] = useState<any | null>(null)
  const [overview, setOverview] = useState<any | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const aliveRef = useRef(true)
  const reqRef = useRef(0)
  const sessionKey = typeof sessionId === 'string' ? sessionId : ''

  useEffect(() => {
    aliveRef.current = true
    setMeta(null)
    setOverview(null)
    setLoadError(null)
    setActionError(null)
    setBusy(false)
    if (!sessionKey) {
      return () => {
        aliveRef.current = false
        reqRef.current += 1
      }
    }
    let ticks = 0
    let inFlight = false
    const refresh = async () => {
      const req = ++reqRef.current
      try {
        const info = await api('/meta')
        if (!aliveRef.current || req !== reqRef.current) return
        setMeta(info)
        if (!info.configured) {
          setOverview(null)
          setLoadError(null)
          return
        }
        const auto = await fetchAutoOverview(sessionKey)
        if (!aliveRef.current || req !== reqRef.current) return
        setOverview(auto ?? null)
        setLoadError(null)
      } catch (err) {
        if (aliveRef.current && req === reqRef.current) setLoadError(describeError(err))
      }
    }
    const run = async () => {
      if (inFlight) return
      inFlight = true
      try {
        await refresh()
      } finally {
        inFlight = false
      }
    }
    void run()
    // Keep the composer control in sync with the session summary and the
    // engine (which auto-restores after a turn completes): 2s visible / 10s hidden.
    const timer = setInterval(() => {
      ticks += 1
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden' && ticks % 5 !== 0) return
      void run()
    }, 2_000)
    const onVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        ticks = 0
        void run()
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
    const offSignal = subscribeAutoSignal((signal) => {
      if (!aliveRef.current || signal.sessionId !== sessionKey) return
      if (typeof signal.paused === 'boolean') {
        setOverview((prev) => (prev ? { ...prev, paused: signal.paused } : prev))
      }
    })
    return () => {
      aliveRef.current = false
      reqRef.current += 1
      clearInterval(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
      offSignal()
    }
  }, [sessionKey])

  const toggle = useCallback(async () => {
    if (!overview || busy || !sessionKey) return
    const nextPaused = !(overview.paused === true)
    setBusy(true)
    setActionError(null)
    try {
      const result = await api('/auto/pause', { method: 'POST', body: { sessionId: sessionKey, paused: nextPaused } })
      if (!aliveRef.current) return
      const serverPaused = typeof result?.paused === 'boolean' ? result.paused : nextPaused
      setOverview((prev) => (prev ? { ...prev, paused: serverPaused } : prev))
      publishAutoSignal({ sessionId: sessionKey, paused: serverPaused })
      // Drop any older in-flight polling reply, then re-read Host truth.
      const req = ++reqRef.current
      fetchAutoOverview(sessionKey)
        .then((fresh) => {
          if (!aliveRef.current || req !== reqRef.current) return
          if (fresh) setOverview(fresh)
        })
        .catch(() => {})
    } catch (err) {
      if (aliveRef.current) setActionError(describeError(err))
    } finally {
      if (aliveRef.current) setBusy(false)
    }
  }, [overview, busy, sessionKey])

  if (!sessionKey) return null

  const configured = meta?.configured === true
  const knownUnconfigured = meta !== null && configured === false
  const paused = overview?.paused === true
  const autoRecallOff = overview?.settings?.autoRecall === false
  const titleUnconfigured = '记忆未连接：请先在「记忆」面板配置数据根后再使用自动记忆开关。'

  if (knownUnconfigured) {
    const tooltipLabel = '记忆未连接，请先配置数据根'
    return (
      <Tooltip label={tooltipLabel} side="top" delayMs={250} portal maxWidth={240}>
        <span className="nwm-input wb-ui">
          <Pressable
            className="nwm-input__toggle is-disabled is-unconfigured wb-ui"
            data-workbench-memory-toggle=""
            data-nwm-action="toggle-pause"
            data-nwm-auto-state="unconfigured"
            data-nwm-connection="disconnected"
            disabled
            aria-pressed={false}
            aria-label={titleUnconfigured}
          >
            <MemoryBrainGlyph />
          </Pressable>
        </span>
      </Tooltip>
    )
  }

  if (loadError && !overview) {
    const unknownTitle = loadError ? `记忆未连接 · 状态未知：${loadError}` : '记忆未连接 · 状态未知'
    return (
      <Tooltip label="记忆未连接 · 状态未知" side="top" delayMs={250} portal maxWidth={240}>
        <span className="nwm-input wb-ui">
          <Pressable
            className="nwm-input__toggle is-disabled is-error wb-ui"
            data-workbench-memory-toggle=""
            data-nwm-action="toggle-pause"
            data-nwm-auto-state="error"
            data-nwm-connection="disconnected"
            data-nwm-toggle-error={loadError}
            disabled
            aria-pressed={false}
            aria-label={unknownTitle}
          >
            <MemoryBrainGlyph />
          </Pressable>
        </span>
      </Tooltip>
    )
  }

  if (!overview || !configured) return null

  const state = paused ? 'paused' : autoRecallOff ? 'disabled' : 'enabled'
  const tooltipLabel = paused
    ? '记忆已暂停 · 点击恢复'
    : autoRecallOff
      ? '记忆已开启 · 自动召回关闭'
      : actionError
        ? '记忆已开启 · 上次切换失败'
        : '记忆已开启 · 点击暂停'
  const ariaLabel = paused
    ? '记忆已暂停，点击恢复本轮自动记忆'
    : autoRecallOff
      ? '记忆已开启：自动召回长期关闭'
      : actionError
        ? `记忆已开启：点击暂停本次与下一轮自动记忆（上次切换失败：${actionError}）`
        : '记忆已开启，点击暂停本次与下一轮自动记忆'

  return (
    <Tooltip label={tooltipLabel} side="top" delayMs={250} portal maxWidth={240}>
      <span className="nwm-input wb-ui">
        <Pressable
          className={`nwm-input__toggle ${paused ? 'is-paused' : ''} ${autoRecallOff ? 'is-off' : ''} ${busy ? 'is-busy' : ''}`.replace(/\s+/g, ' ').trim()}
          data-workbench-memory-toggle=""
          data-nwm-action="toggle-pause"
          data-nwm-auto-state={state}
          data-nwm-connection="connected"
          aria-pressed={paused}
          aria-label={ariaLabel}
          aria-busy={busy || undefined}
          disabled={busy || autoRecallOff}
          onClick={() => void toggle()}
        >
          <MemoryBrainGlyph />
          {busy ? <span className="nwm-sr" role="status">正在切换自动记忆</span> : null}
        </Pressable>
        {actionError ? (
          <span className="nwm-sr" role="alert">自动记忆切换失败：{actionError}</span>
        ) : null}
      </span>
    </Tooltip>
  )
}
