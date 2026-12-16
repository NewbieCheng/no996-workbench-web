// A local clock, not elapsed animation time. Both renderers share these weights.
function ramp(start: number, end: number, hour: number) {
  const t = Math.min(1, Math.max(0, (hour - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

export type LightingMode = 'auto' | 'light' | 'dark'

export function daylight(now: Date, mode: LightingMode = 'auto') {
  const hour = mode === 'light' ? 12 : mode === 'dark' ? 0 : now.getHours() + now.getMinutes() / 60
  const morning = hour < 12
  const night = morning ? 1 - ramp(5, 6.75, hour) : ramp(18, 19.75, hour)
  const day = morning ? ramp(6.75, 8.5, hour) : 1 - ramp(16.5, 18, hour)
  const gold = 1 - day - night
  // Only the visible arc is needed; the dark part of each orbit is off duty.
  const sunArc = Math.max(0, Math.min(1, (hour - 5) / 14.75))
  const moonArc = ((hour + 6) % 24) / 12.75
  return { morning, night, day, gold, sunArc, moonArc, dark: hour < 6 || hour >= 19 }
}

export type Daylight = ReturnType<typeof daylight>
