import { Matrix4, Object3D } from 'three'
import { appearance } from './appearance.ts'
import { deskStation, point, FLOOR_HEIGHT } from './blueprint.ts'
import { createVoxelMaterial, PALETTE } from './palette.ts'
import { MovingVoxels } from './voxels.ts'

const root = new Object3D()
const bone = new Object3D()
const joint = new Matrix4()

// Same order as the team roster: terrace, planning hub, four specialists, court.
export const poses = [
  { position: point(4.95, FLOOR_HEIGHT + 0.02, -1.82), facing: 0.55, motion: 'talk' },
  { ...deskStation(0), motion: 'work' },
  { position: point(-4.85, 0.02, 6.22), facing: 0.85, motion: 'write' },
  { ...deskStation(4), motion: 'work' },
  { position: point(15.15, 0.08, -3.25), facing: 0.62, motion: 'talk' },
  { position: point(3.75, 0.02, 3.63), facing: 0.12, motion: 'read' },
  { position: point(12.04, 0.07, 1.78), facing: 0.32, motion: 'play' },
] as const

// The reviewer paces along the court. The projected label, hit box and mail
// endpoints use the same position as the mesh on every rendered frame.
export function courtOffset(time: number) {
  return 1.18 * Math.sin(time * 0.85)
}

export class Characters {
  readonly voxels = new MovingVoxels(320, 'residents', createVoxelMaterial())

  /**
   * Build the voxel instances for the visible seats only. The default is an
   * empty set: callers must pass the verified working seat indexes, so an
   * unconfirmed state never draws a resident.
   */
  draw(time: number, selected: number, visible: ReadonlySet<number> | readonly number[] = []): void {
    const v = this.voxels
    const isVisible = visible instanceof Set
      ? (index: number) => visible.has(index)
      : (index: number) => Array.isArray(visible) && visible.includes(index)
    v.begin()
    for (const [index, actor] of poses.entries()) {
      if (!isVisible(index)) continue
      const clothes = appearance(index - 1)
      const isLeader = index === 0
      const seated = actor.motion === 'work' || actor.motion === 'read'
      const breathe = Math.sin(time * 2.1 + index) * 0.018
      const hip = seated ? 0.59 : 0.46
      const bodyY = (seated ? 0.87 : 0.71) + breathe
      const headY = (seated ? 1.27 : 1.11) + breathe * 1.15
      const walking = actor.motion === 'play'
      const offset = walking ? courtOffset(time) : 0
      const stride = walking ? Math.sin(time * 6.8) * Math.cos(time * 0.85) : 0
      root.position.set(actor.position.x + offset, actor.position.y + Math.abs(stride) * .045, actor.position.z)
      root.rotation.set(0, walking ? 1.28 * Math.tanh(4 * Math.cos(time * .85)) : actor.facing, 0)

      root.scale.setScalar(seated ? 1.22 : 1.5)
      root.updateMatrix()
      const parent = root.matrix
      v.box(parent, 0, bodyY, 0, 0.4, 0.42, 0.26, clothes.shirt)
      v.box(parent, 0, hip, 0, 0.33, 0.15, 0.27, clothes.trousers)
      v.box(parent, 0, bodyY + 0.23, 0, 0.14, 0.09, 0.14, clothes.skin)
      v.box(parent, 0, headY, 0.025, 0.43, 0.4, 0.38, clothes.skin)
      v.box(parent, 0, headY + 0.205, 0.005, 0.45, 0.1, 0.4, clothes.hair)
      v.box(parent, 0, headY + 0.025, -0.172, 0.44, 0.34, 0.06, clothes.hair)
      v.box(parent, -0.13, headY + 0.14, 0.206, 0.2, 0.13, 0.06, clothes.hair)
      for (const side of [-1, 1]) {
        v.box(parent, side * 0.233, headY - 0.025, 0.03, 0.05, 0.115, 0.12, clothes.skin)
        v.box(parent, side * 0.091, headY + 0.015, 0.222, 0.042, 0.06, 0.028, '#273b41')
        v.box(parent, side * 0.092, headY + 0.034, 0.239, 0.014, 0.018, 0.008, '#fff9ed')
        v.box(parent, side * 0.137, headY - 0.067, 0.218, 0.052, 0.027, 0.014, '#df9c87')
      }
      v.box(parent, 0, headY - 0.066, 0.237, 0.054, 0.04, 0.04, clothes.skin)
      v.box(parent, 0, headY - 0.12, 0.222, 0.061, 0.018, 0.015, '#955f52')
      if (clothes.hat) {
        v.box(parent, 0, headY + 0.295, 0, 0.43, 0.1, 0.39, clothes.trim)
        v.box(parent, 0, headY + 0.22, 0.1, 0.55, 0.065, 0.55, clothes.trim)
        if (isLeader) {
          // Crisp coastal-atelier ribbon band on the leader's hat
          v.box(parent, 0, headY + 0.258, 0.01, 0.45, 0.042, 0.41, PALETTE.terracotta)
        }
      }
      if (clothes.glasses) {
        for (const side of [-1, 1]) {
          v.box(parent, side * 0.096, headY + 0.014, 0.234, 0.15, 0.102, 0.035, '#35484b')
          v.box(parent, side * 0.096, headY + 0.014, 0.257, 0.104, 0.057, 0.012, '#bed6cf')
        }
        v.box(parent, 0, headY + 0.015, 0.251, 0.06, 0.025, 0.026, '#35484b')
      }
      v.box(parent, 0, bodyY + 0.09, 0.138, 0.055, 0.25, 0.025, isLeader ? PALETTE.ochre : clothes.trim)
      v.box(parent, 0.11, bodyY + 0.05, 0.144, 0.08, 0.07, 0.022, isLeader ? PALETTE.terracotta : clothes.trim)
      v.box(parent, 0, hip + 0.073, 0.147, 0.08, 0.055, 0.022, '#d4bd8e')
      for (const side of [-1, 1]) {
        if (seated) {
          v.box(parent, side * 0.103, hip, 0.12, 0.145, 0.17, 0.24, clothes.trousers)
          v.box(parent, side * 0.103, hip - 0.265, 0.24, 0.14, 0.51, 0.16, clothes.trousers)
          v.box(parent, side * 0.103, hip - 0.53, 0.285, 0.18, 0.1, 0.26, '#f4ead6')
        } else {
          v.box(parent, side * 0.11, 0.28, side * stride * .075, 0.15, 0.41, 0.17, clothes.trousers, -side * stride * .36)
          v.box(parent, side * 0.11, 0.05 + Math.max(0,side * stride) * .055, 0.04 + side * stride * .15, 0.18, 0.1, 0.25, '#f4ead6')
        }
        const typing = Math.sin(time * 11 + side * 1.8) * 0.12
        const waving = actor.motion === 'talk' && side === -1
        const dribbling = actor.motion === 'play' && side === 1
        const armAngle = dribbling ? -0.35 - Math.sin(time * 8.17) * 0.48
          : actor.motion === 'write' ? -1.25 + typing * 0.4
          : actor.motion === 'read' ? -1.25
          : seated ? -1.35 + typing
          : waving ? -1.75 + Math.sin(time * 3) * 0.35 : 0
        bone.position.set(side * 0.27, bodyY + 0.15, 0)
        bone.rotation.set(armAngle, 0, side * 0.06)
        bone.updateMatrix()
        joint.multiplyMatrices(parent, bone.matrix)
        v.box(joint, 0, -0.1, 0, 0.135, 0.24, 0.17, clothes.shirt)
        v.box(joint, 0, -0.27, 0, 0.112, 0.14, 0.125, clothes.skin)
        v.box(joint, 0, -0.355, 0.015, 0.13, 0.11, 0.14, clothes.skin)
        if (dribbling) {
          const bounce = (time * 1.3) % 1
          v.box(parent, 0.32, 0.12 + 1.95 * bounce * (1 - bounce), 0.23, 0.2, 0.2, 0.2, PALETTE.terracotta, 0, time * 2)
        }
      }
      if (actor.motion === 'read' || actor.motion === 'write') {
        v.box(parent, 0, bodyY + 0.04, 0.32, 0.42, 0.04, 0.25, clothes.shirt, -0.45)
        v.box(parent, 0, bodyY + 0.062, 0.32, 0.37, 0.02, 0.23, '#f3e8c9', -0.45)
      }
      if (selected === index) {
        const y = actor.position.y + 0.03
        const paint = PALETTE.ochre
        for (const side of [-1, 1]) {
          for (const end of [-1, 1]) {
            v.box(undefined, root.position.x + side * 0.4, y, actor.position.z + end * 0.32, 0.06, 0.045, 0.22, paint)
            v.box(undefined, root.position.x + side * 0.32, y, actor.position.z + end * 0.4, 0.22, 0.045, 0.06, paint)
          }
        }
      }
    }
    v.end()
  }
}
