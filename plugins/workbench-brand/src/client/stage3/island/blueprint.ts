/** Resident positions mark the feet on land and the waterline while swimming. */
export interface Position { x: number; y: number; z: number }
export interface Bounds { minX: number; maxX: number; minZ: number; maxZ: number }
export interface Station {
  id: string
  activity: 'work'
  position: Position
  facing: number
}

export const LAND: Bounds = { minX: -9.5, maxX: 17.5, minZ: -10, maxZ: 7 }
export const PLINTH: Bounds = { minX: -11.5, maxX: 19.5, minZ: -12, maxZ: 11.7 }
export const POOL: Bounds = { minX: -7.75, maxX: -1.25, minZ: 0.5, maxZ: 5.5 }
export const TASK_WALL: Bounds = { minX: -9.1, maxX: -0.05, minZ: -9.95, maxZ: -9.25 }

export const FLOOR_HEIGHT = 3.2
export const POOL_LEVEL = -0.35
export const SEA_LEVEL = -0.65
export const STAIR_COUNT = 16

export const TREES = [
  { x: -8.9, z: -6.0, height: 4.1, lean: 0.22 },
  { x: -8.7, z: 6.1, height: 3.8, lean: -0.3 },
  { x: 8.55, z: 5.1, height: 4.5, lean: -0.35 },
  { x: 9.1, z: -6.0, height: 4.2, lean: 0.2 },
  { x: 16.8, z: 3.5, height: 4.6, lean: -0.12 },
  { x: 10.1, z: -9.0, height: 4.7, lean: -0.2 },
  { x: 16.7, z: -9.2, height: 4.2, lean: 0.1 },
] as const

export const BROADLEAF_TREES = [
  { x: 1.5, z: -8.9, height: 3.5 },
  { x: 7.9, z: -9.1, height: 3.4 },
] as const

export const LAMP_POSTS = [
  { x: 0, z: 5.9 },
  { x: 8.5, z: 0.8 },
  { x: -8.5, z: 5.9 },
  { x: 2.55, z: 1.2 },
] as const

export const point = (x: number, y: number, z: number): Position => ({ x, y, z })
/** Computes the lighthouse headland anchor outside the northwest shore. */
export function lighthouseAnchor(west: number): { readonly x: number; readonly z: number } {
  return { x: west - 0.95, z: -10.55 }
}

/**
 * Center-first seat order inside each 9-desk studio block:
 * seat 0 is the Leader Command Hub right in front of the Task Board Wall,
 * followed by the heart of the studio before filling corners.
 */
const DESK_SLOTS: readonly (readonly [col: number, row: number])[] = [
  [1, 0], // 0: Leader Command Hub (front-center of back row, right below the Task Wall)
  [0, 1], // 1: mid-left
  [1, 1], // 2: studio center
  [2, 1], // 3: mid-right
  [0, 2], // 4: front-left (poolside)
  [1, 2], // 5: front-center
  [2, 2], // 6: front-right (by stairs)
  [0, 0], // 7: back-left
  [2, 0], // 8: back-right
]

export function deskStation(index: number): Station {
  const [column, row] = DESK_SLOTS[index % 9]!
  const wing = Math.floor(index / 9)
  const x = -7.7 + column * 3.2 - wing * 10.3
  const z = -6.75 + row * 2.5
  return {
    id: `desk-${index}`,
    activity: 'work',
    position: point(x, 0, z),
    facing: Math.PI,
  }
}
