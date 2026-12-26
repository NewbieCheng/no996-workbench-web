import { ARCHIVE_DEFAULT_LOCAL_TIME, ArchiveError } from './archive-model.ts'

// Space-timezone calendar arithmetic. All functions are pure and use Intl only.

const formatterCache = new Map<string, Intl.DateTimeFormat>()

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  const cached = formatterCache.get(timeZone)
  if (cached !== undefined) return cached
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    calendar: 'gregory',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  // Force one format call so invalid zones fail before being cached.
  formatter.format(new Date(0))
  formatterCache.set(timeZone, formatter)
  return formatter
}

export function assertArchiveTimeZone(timeZone: unknown): asserts timeZone is string {
  if (typeof timeZone !== 'string' || timeZone.trim() === '' || timeZone.length > 80) {
    throw new ArchiveError('ARCHIVE_TIMEZONE_INVALID', '空间时区必须是有效的 IANA 时区标识')
  }
  try {
    formatterFor(timeZone)
  } catch {
    throw new ArchiveError('ARCHIVE_TIMEZONE_INVALID', '空间时区必须是有效的 IANA 时区标识')
  }
}

interface ZonedParts {
  readonly year: number
  readonly month: number
  readonly day: number
  readonly hour: number
  readonly minute: number
  readonly second: number
}

interface WallTime extends ZonedParts {
  readonly millisecond: number
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function zonedParts(ms: number, timeZone: string): ZonedParts {
  const values: Record<string, number> = {}
  for (const part of formatterFor(timeZone).formatToParts(new Date(ms))) {
    if (part.type === 'year' || part.type === 'month' || part.type === 'day'
      || part.type === 'hour' || part.type === 'minute' || part.type === 'second') {
      values[part.type] = Number(part.value)
    }
  }
  const hour = values.hour === 24 ? 0 : values.hour
  if (![values.year, values.month, values.day, hour, values.minute, values.second].every(Number.isFinite)) {
    throw new ArchiveError('ARCHIVE_TIMEZONE_INVALID', '空间时区无法换算本地时间')
  }
  return { year: values.year, month: values.month, day: values.day, hour, minute: values.minute, second: values.second }
}

function wallTimeInZone(ms: number, timeZone: string): WallTime {
  return { ...zonedParts(ms, timeZone), millisecond: ((ms % 1000) + 1000) % 1000 }
}

function localOrdinalAt(ms: number, timeZone: string): number {
  const parts = zonedParts(ms, timeZone)
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
    + (((ms % 1000) + 1000) % 1000)
}

/**
 * Convert a local wall clock in an IANA zone to a UTC instant. Repeated local
 * times (fall-back) choose the earlier instant; skipped local times
 * (spring-forward gap) choose the first valid instant after the gap.
 */
function localWallTimeToUtc(wall: WallTime, timeZone: string): number {
  const target = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second, wall.millisecond)
  const offsets = new Set<number>()
  for (const probe of [target - 36 * 3_600_000, target, target + 36 * 3_600_000]) {
    const parts = zonedParts(probe, timeZone)
    const localAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
    const probeSecond = Math.floor(probe / 1000) * 1000
    offsets.add(localAsUtc - probeSecond)
  }
  const candidates: number[] = []
  for (const offset of offsets) {
    const candidate = target - offset
    if (localOrdinalAt(candidate, timeZone) === target) candidates.push(candidate)
  }
  if (candidates.length > 0) return Math.min(...candidates)
  // Nonexistent wall time: binary-search the first instant whose local clock is
  // at or after the requested wall clock.
  let lo = target - 36 * 3_600_000
  let hi = target + 36 * 3_600_000
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (localOrdinalAt(mid, timeZone) >= target) hi = mid
    else lo = mid + 1
  }
  return lo
}

export function assertRetentionDays(retentionDays: unknown): asserts retentionDays is number {
  if (typeof retentionDays !== 'number' || !Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 3650) {
    throw new ArchiveError('ARCHIVE_RETENTION_INVALID', '保留天数必须是 1 到 3650 的整数')
  }
}

export function parseLocalTime(localTime: unknown): number {
  if (typeof localTime !== 'string') throw new ArchiveError('ARCHIVE_LOCAL_TIME_INVALID', '本地触发时间必须是 HH:mm')
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(localTime)
  if (match === null) throw new ArchiveError('ARCHIVE_LOCAL_TIME_INVALID', '本地触发时间必须是 HH:mm')
  return Number(match[1]) * 60 + Number(match[2])
}

function localDateString(now: Date, timeZone: string): string {
  const parts = zonedParts(now.getTime(), timeZone)
  return `${String(parts.year).padStart(4, '0')}-${pad2(parts.month)}-${pad2(parts.day)}`
}

function previousDateString(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (match === null) throw new ArchiveError('ARCHIVE_DATE_INVALID', '业务日期格式无效')
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) - 86_400_000
  const value = new Date(ms)
  return `${String(value.getUTCFullYear()).padStart(4, '0')}-${pad2(value.getUTCMonth() + 1)}-${pad2(value.getUTCDate())}`
}

/**
 * Space-local calendar-day rollback: same local wall clock N calendar days
 * earlier, then converted back to a UTC timestamp. Handles DST offsets.
 */
export function archiveThreshold(now: Date, retentionDays: number, timeZone: string): Date {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) throw new ArchiveError('ARCHIVE_CLOCK_INVALID', '固定时钟无效')
  assertRetentionDays(retentionDays)
  assertArchiveTimeZone(timeZone)
  const wall = wallTimeInZone(now.getTime(), timeZone)
  const date = new Date(Date.UTC(wall.year, wall.month - 1, wall.day) - retentionDays * 86_400_000)
  const target: WallTime = {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: wall.hour,
    minute: wall.minute,
    second: wall.second,
    millisecond: wall.millisecond,
  }
  return new Date(localWallTimeToUtc(target, timeZone))
}

/**
 * The due business date for one daily local scan. Before the scheduled local
 * time the previous date is still due; after it today is due. This makes the
 * first online trigger after missed days perform at most one catch-up scan.
 */
export function resolveArchiveBusinessDate(now: Date, timeZone: string, localTime: string = ARCHIVE_DEFAULT_LOCAL_TIME): string {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) throw new ArchiveError('ARCHIVE_CLOCK_INVALID', '固定时钟无效')
  assertArchiveTimeZone(timeZone)
  const scheduledMinutes = parseLocalTime(localTime)
  const parts = zonedParts(now.getTime(), timeZone)
  const currentMinutes = parts.hour * 60 + parts.minute
  const today = localDateString(now, timeZone)
  return currentMinutes >= scheduledMinutes ? today : previousDateString(today)
}

export function formatLocalDateTime(ms: number, timeZone: string): string {
  const parts = zonedParts(ms, timeZone)
  return `${String(parts.year).padStart(4, '0')}-${pad2(parts.month)}-${pad2(parts.day)} ${pad2(parts.hour)}:${pad2(parts.minute)}:${pad2(parts.second)}`
}
