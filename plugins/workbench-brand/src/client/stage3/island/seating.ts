// Pure seating/mapping helpers for the ported island.
// No `three`/React imports here so the mapping can be unit-tested on its own.
//
// `characters.ts` owns the seven rendered poses in this exact order:
// terrace, planning hub, four specialist desks, court. The labels below are
// stable physical seat ids (not role names or array positions); a team template
// binds its own roles to station index 0..6 and keeps that binding saved.

export interface IslandSeatDefinition {
  readonly index: number
  readonly id: string
  readonly label: string
  readonly motion: 'talk' | 'work' | 'write' | 'read' | 'play'
}

export const ISLAND_SEATS: readonly IslandSeatDefinition[] = [
  { index: 0, id: 'terrace', label: '露台', motion: 'talk' },
  { index: 1, id: 'planning-hub', label: '策划中枢', motion: 'work' },
  { index: 2, id: 'specialist-1', label: '专家位一', motion: 'write' },
  { index: 3, id: 'specialist-2', label: '专家位二', motion: 'work' },
  { index: 4, id: 'specialist-3', label: '专家位三', motion: 'talk' },
  { index: 5, id: 'specialist-4', label: '专家位四', motion: 'read' },
  { index: 6, id: 'court', label: '球场', motion: 'play' },
] as const

export const ISLAND_SEAT_COUNT = ISLAND_SEATS.length
export const ISLAND_POSE_IDS: readonly string[] = ISLAND_SEATS.map(seat => seat.id)
export const ISLAND_POSE_LABELS: readonly string[] = ISLAND_SEATS.map(seat => seat.label)

export interface IslandMember {
  id: string
  label?: string
  name?: string
  role?: string
  task?: string
  color?: string
  stationIndex?: number | null
  posesIndex?: number | null
  status?: string
  selected?: boolean
  [key: string]: unknown
}

export interface IslandSeat extends IslandSeatDefinition {
  member: IslandMember | null
}

export type IslandOverflowReason =
  | 'duplicate-id'
  | 'invalid-index'
  | 'conflicting-index'
  | 'seat-taken'
  | 'unbound'
  | 'overflow'

export interface IslandOverflowEntry {
  member: IslandMember
  reason: IslandOverflowReason
}

export interface IslandPlacedMember {
  index: number
  id: string
  label: string
  member: IslandMember
}

export interface IslandSeating {
  /** Always seven entries in pose order; `member` is null for an empty seat. */
  seats: IslandSeat[]
  placed: IslandPlacedMember[]
  /** Every member that was not placed in a seat, in input order, untruncated. */
  overflow: IslandOverflowEntry[]
  overflowIds: string[]
  seatIndexById: Record<string, number>
}

export interface MapMembersOptions {
  /**
   * When true, members without `posesIndex`/`stationIndex` fill the lowest free
   * seats in array order (the first-version ordered-roster behavior).
   * Default false: no array-position guessing, such members are reported in
   * `overflowIds` with reason `unbound` and those seats stay empty.
   */
  sequential?: boolean
}

export function isValidSeatIndex(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < ISLAND_SEAT_COUNT
}

export function mapMembersToSeats(
  members: readonly IslandMember[] | null | undefined,
  options: MapMembersOptions = {},
): IslandSeating {
  const seats: IslandSeat[] = ISLAND_SEATS.map(seat => ({ ...seat, member: null }))
  const overflow: IslandOverflowEntry[] = []
  const pending: IslandMember[] = []
  const seenIds = new Set<string>()

  const reject = (member: IslandMember, reason: IslandOverflowReason) => {
    overflow.push({ member, reason })
  }

  for (const member of members ?? []) {
    if (member === null || typeof member !== 'object' || typeof member.id !== 'string' || member.id.length === 0) continue
    if (seenIds.has(member.id)) {
      reject(member, 'duplicate-id')
      continue
    }
    seenIds.add(member.id)

    const poseRaw = member.posesIndex
    const stationRaw = member.stationIndex
    const hasPose = poseRaw !== undefined && poseRaw !== null
    const hasStation = stationRaw !== undefined && stationRaw !== null
    if (!hasPose && !hasStation) {
      pending.push(member)
      continue
    }
    const poseValid = hasPose && isValidSeatIndex(poseRaw)
    const stationValid = hasStation && isValidSeatIndex(stationRaw)
    if ((hasPose && !poseValid) || (hasStation && !stationValid)) {
      reject(member, 'invalid-index')
      continue
    }
    if (hasPose && hasStation && poseRaw !== stationRaw) {
      reject(member, 'conflicting-index')
      continue
    }
    const index = hasPose ? (poseRaw as number) : (stationRaw as number)
    if (seats[index].member !== null) {
      reject(member, 'seat-taken')
      continue
    }
    seats[index].member = member
  }

  if (options.sequential === true) {
    for (const member of pending) {
      const free = seats.find(seat => seat.member === null)
      if (free === undefined) {
        reject(member, 'overflow')
        continue
      }
      free.member = member
    }
  } else {
    for (const member of pending) reject(member, 'unbound')
  }

  const placed: IslandPlacedMember[] = []
  const seatIndexById: Record<string, number> = {}
  for (const seat of seats) {
    if (seat.member === null) continue
    placed.push({ index: seat.index, id: seat.id, label: seat.label, member: seat.member })
    seatIndexById[seat.member.id] = seat.index
  }

  return {
    seats,
    placed,
    overflow,
    overflowIds: overflow.map(entry => entry.member.id),
    seatIndexById,
  }
}

/** Map a selected member id (or the first `selected: true` member) to a pose index. */
export function resolveSelectedSeat(seating: IslandSeating, selectedId?: string | null): number {
  if (selectedId !== undefined && selectedId !== null) return seating.seatIndexById[selectedId] ?? -1
  const picked = seating.placed.find(entry => entry.member.selected === true)
  return picked === undefined ? -1 : picked.index
}
