/**
 * Build-time adapter for the legacy `@/app/ThemeProvider` import.
 *
 * In the official DSH client the single theme owner is `ctx.theme`. This shim
 * keeps the legacy shell's `{ dark, setMode }` shape while reading and writing
 * that official service; it never owns a second theme preference.
 */
import { useSyncExternalStore } from 'react'

type ThemeMode = 'light' | 'dark' | 'system'

let dark = false
let setPreference: ((mode: ThemeMode) => void) | null = null
let disconnectSource: (() => void) | null = null
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of [...listeners]) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function getDark(): boolean {
  return dark
}

/** Publish a new resolved color scheme from the official theme service. */
export function setNo996Dark(next: boolean): void {
  if (dark === next) return
  dark = next
  emit()
}

/**
 * Connect the shim to the official theme service for the plugin lifetime.
 * The returned disposer disconnects the service listener and clears the
 * bridge so no listener survives plugin unload.
 */
export function connectNo996Theme(options: {
  readonly dark: boolean
  readonly setMode: (mode: ThemeMode) => void
  readonly subscribe: (listener: () => void) => () => void
}): () => void {
  disconnectSource?.()
  dark = options.dark
  setPreference = options.setMode
  disconnectSource = options.subscribe(emit)
  emit()
  return () => {
    disconnectSource?.()
    disconnectSource = null
    setPreference = null
    emit()
  }
}

export function useTheme(): { readonly dark: boolean; readonly setMode: (mode: ThemeMode) => void } {
  const value = useSyncExternalStore(subscribe, getDark, getDark)
  return {
    dark: value,
    setMode: (mode: ThemeMode) => { setPreference?.(mode) },
  }
}
