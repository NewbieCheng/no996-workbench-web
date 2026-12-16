import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { daylight, type LightingMode } from './daylight'

type ThemeMode = 'system' | LightingMode
const ThemeContext = createContext<{ mode: ThemeMode; dark: boolean; setMode: (mode: ThemeMode) => void }>({
  mode: 'system', dark: false, setMode: () => {},
})
const DaylightContext = createContext(daylight(new Date()))

export function ThemeProvider({ children, timed = false }: { children: ReactNode; timed?: boolean }) {
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('no996-web-theme')
      if (saved === 'dark' || saved === 'light') return saved
    } catch { /* Private browsing can disable storage. */ }
    return timed ? 'auto' : 'system'
  })
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (mode !== 'system') return
    const media = matchMedia('(prefers-color-scheme: dark)')
    const change = () => setSystemDark(media.matches)
    change()
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [mode])

  useLayoutEffect(() => {
    if (mode !== 'auto') return
    let timer: number
    function sync() {
      window.clearTimeout(timer)
      if (document.hidden) return
      const date = new Date()
      setNow(date)
      timer = window.setTimeout(sync, 60000 - date.getSeconds() * 1000 - date.getMilliseconds())
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [mode])

  const lighting = useMemo(() => daylight(now, mode === 'system' ? (systemDark ? 'dark' : 'light') : mode),
    [mode, now, systemDark])
  const { dark } = lighting
  const theme = useMemo(() => ({ mode, dark, setMode }), [mode, dark])
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = dark ? 'dark' : 'light'
    root.classList.toggle('dark', dark)
    root.style.colorScheme = root.dataset.theme
    try { localStorage.setItem('no996-web-theme', mode) } catch { /* Keep the in-memory setting. */ }
  }, [mode, dark])

  return (
    <ThemeContext.Provider value={theme}>
      <DaylightContext.Provider value={lighting}>{children}</DaylightContext.Provider>
    </ThemeContext.Provider>
  )
}
export function useTheme() { return useContext(ThemeContext) }
export function useDaylight() { return useContext(DaylightContext) }
