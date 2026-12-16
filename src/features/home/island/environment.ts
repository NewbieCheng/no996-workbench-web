import {
  BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, Object3D,
  ShaderMaterial, Uniform,
} from 'three'
import {
  FLOOR_HEIGHT, LAND, PLINTH, POOL, POOL_LEVEL, SEA_LEVEL,
} from './blueprint.ts'
import { PALETTE } from './palette.ts'
import type { Daylight } from '../../../app/daylight'
import { MovingVoxels, Voxels } from './voxels.ts'

function water(
  rectangles: readonly (readonly [number, number, number, number])[],
  level: number,
  pool: boolean,
  west: number,
): Mesh<BufferGeometry, ShaderMaterial> {
  const positions: number[] = []
  for (const [x1, x2, z1, z2] of rectangles) {
    positions.push(x1, level, z1, x1, level, z2, x2, level, z2, x1, level, z1, x2, level, z2, x2, level, z1)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: new Uniform(0),
      night: new Uniform(0),
      gold: new Uniform(0),
      pool: new Uniform(pool ? 1 : 0),
      landBounds: new Uniform([west, LAND.maxX, LAND.minZ, LAND.maxZ]),
    },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform float night;
      uniform float gold;
      uniform float pool;
      uniform vec4 landBounds;
      varying vec3 world;
      void main() {
        vec2 p = world.xz;
        float swell = sin(p.x * 1.6 + p.y * 1.15 + time * 0.78) * sin(p.y * 2.0 - time * 0.58);
        float caustic = pow(max(0.0, sin(p.x * 5.6 + sin(p.y * 2.8 + time)) * sin(p.y * 4.8 - time * 0.68)), 10.0);
        float glint = pow(max(0.0, sin(p.x * 3.1 + p.y * 4.1 + time) * sin(p.x * 1.4 - p.y * 2.1 - time * 0.5)), 24.0);

        // Signed distance outside island coast for shallows color & animated foam rim
        float dx = max(max(landBounds.x - p.x, 0.0), p.x - landBounds.y);
        float dz = max(max(landBounds.z - p.y, 0.0), p.y - landBounds.w);
        float shoreDist = length(vec2(dx, dz));
        float shallow = (1.0 - pool) * exp(-shoreDist * 0.68);
        float foamWave = sin(shoreDist * 7.5 - time * 1.9 + sin(p.x * 1.8 + p.y * 1.4) * 1.4);
        float foam = (1.0 - pool) * (1.0 - smoothstep(0.05, 0.92, shoreDist)) * smoothstep(0.32, 0.85, foamWave) * 0.28;

        vec3 deepSea = mix(vec3(0.008, 0.43, 0.83), vec3(0.08, 0.88, 0.78), shallow);
        vec3 poolCol = vec3(0.024, 0.69, 0.86);
        vec3 base = mix(deepSea, poolCol, pool);

        base = mix(base, mix(vec3(0.004, 0.048, 0.18), vec3(0.015, 0.34, 0.47), max(shallow, pool)), night);
        base = mix(base, base * vec3(0.8, 0.57, 0.69) + vec3(0.18, 0.055, 0.02), gold);
        vec3 c = base + (swell * 0.032 + caustic * 0.28 + vec3(foam)) * (1.0 - 0.7 * night)
          + glint * mix(vec3(0.6), vec3(1.0, 0.55, 0.19), gold);
        gl_FragColor = vec4(c, mix(0.88, 0.70, pool));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new Mesh(geometry, material)
  mesh.name = pool ? 'pool-water' : 'sea-water'
  mesh.renderOrder = 3
  return mesh
}

export class Environment {
  readonly group = new Group()
  sea = water(
    [
      [PLINTH.minX + 0.08, LAND.minX, PLINTH.minZ + 0.08, PLINTH.maxZ - 0.08],
      [LAND.maxX, PLINTH.maxX - 0.08, PLINTH.minZ + 0.08, PLINTH.maxZ - 0.08],
      [LAND.minX, LAND.maxX, PLINTH.minZ + 0.08, LAND.minZ],
      [LAND.minX, LAND.maxX, LAND.maxZ, PLINTH.maxZ - 0.08],
    ],
    SEA_LEVEL,
    false,
    LAND.minX,
  )
  readonly pool = water([[POOL.minX + 0.08, POOL.maxX - 0.08, POOL.minZ + 0.08, POOL.maxZ - 0.08]], POOL_LEVEL, true, LAND.minX)
  readonly moving = new MovingVoxels(1400, 'island-life')
  readonly glass = new MovingVoxels(24, 'lift-glass', new MeshBasicMaterial({ color: PALETTE.glass, transparent: true, opacity: 0.2, depthWrite: false }))
  readonly cloudMaterial = new MeshBasicMaterial()
  readonly sky = new MovingVoxels(24, 'sky', this.cloudMaterial)
  private readonly boat = new Object3D()
  private readonly frame = new Matrix4()
  constructor() {
    const windows = new Voxels()
    for (const x of [7.3, 8.7]) windows.box(x, 2.2, -2, 0.04, 4.3, 1.42, PALETTE.glass)
    windows.box(8, 2.2, -2.7, 1.42, 4.3, 0.04, PALETTE.glass)
    const glazing = windows.build('lift-windows', new MeshBasicMaterial({ transparent: true, opacity: 0.14, depthWrite: false }))
    glazing.castShadow = false
    glazing.receiveShadow = false
    this.glass.mesh.castShadow = false
    this.glass.mesh.renderOrder = 4
    this.sky.mesh.castShadow = false
    this.sky.mesh.receiveShadow = false
    this.group.add(this.sea, this.pool, this.moving.mesh, this.glass.mesh, this.sky.mesh, glazing)
  }

  setDaylight({ night, gold }: Daylight) {
    this.cloudMaterial.color.setRGB(1 - night * 0.93, 1 - night * 0.88 - gold * 0.42, 1 - night * 0.76 - gold * 0.6)
    for (const surface of [this.sea, this.pool]) {
      surface.material.uniforms.night.value = night
      surface.material.uniforms.gold.value = gold
    }
  }

  update(time: number): void {
    for (const surface of [this.sea, this.pool]) surface.material.uniforms.time!.value = time
    const v = this.moving
    v.begin()
    const lift = { y: FLOOR_HEIGHT * (0.5 - 0.5 * Math.cos(time * 0.42)), doors: 0.8 }
    v.box(undefined, 8, lift.y - 0.065, -2, 1.34, 0.13, 1.34, '#5e928f')
    v.box(undefined, 8, lift.y + 1.13, -2, 1.34, 0.1, 1.34, '#e0ede0')
    v.box(undefined, 8, lift.y + 0.62, -2.64, 1.25, 1.18, 0.055, '#8cb8ad')
    v.box(undefined, 8, lift.y + 0.58, -2.58, 1.2, 0.035, 0.07, PALETTE.limestone)
    v.box(undefined, 8, (lift.y + 1.2 + 4.45) / 2, -2.5, 0.025, Math.max(0.01, 4.45 - lift.y - 1.2), 0.025, PALETTE.slateSoft)
    this.glass.begin()
    for (const y of [0, FLOOR_HEIGHT]) {
      const open = Math.abs(lift.y - y) < 0.05 ? lift.doors : 0
      for (const side of [-1, 1]) {
        const x = 8 + side * (0.33 + open * 0.57)
        this.glass.box(undefined, x, y + 0.55, -1.285, 0.64, 1.08, 0.06, PALETTE.glass)
        v.box(undefined, x + side * 0.3, y + 0.55, -1.275, 0.035, 1.08, 0.065, '#5e908a')
      }
    }
    this.glass.end()

    // 8. Coastal shoreline foam wavelets
    for (let i = 0; i < 34; i += 1) {
      const x = -9 + i * 0.77
      if (x > 4.5 && x < 6.5) continue
      v.box(undefined, x, SEA_LEVEL + 0.022, 7.45 + Math.sin(time * 0.58 + i * 0.32) * 0.09, 0.42 + Math.sin(time + i) * 0.1, 0.02, 0.036, PALETTE.foam)
    }

    // 9. Bobbing coastal sailboat
    this.boat.position.set(2.9, SEA_LEVEL + 0.04 + Math.sin(time * 0.7) * 0.035, 8.75)
    this.boat.rotation.set(0, -0.24, Math.sin(time * 0.75) * 0.025)
    this.boat.updateMatrix()
    this.frame.copy(this.boat.matrix)
    v.box(this.frame, 0, 0, 0, 0.7, 0.19, 1.5, PALETTE.terracotta)
    v.box(this.frame, 0, 0.12, 0, 0.9, 0.13, 1.8, PALETTE.plaster)
    v.box(this.frame, 0, 0.21, 0, 0.61, 0.09, 1.32, PALETTE.teal)
    for (const z of [-0.45, 0.35]) v.box(this.frame, 0, 0.27, z, 0.68, 0.09, 0.2, PALETTE.oak)
    v.box(this.frame, 0, 1.02, -0.2, 0.065, 1.6, 0.065, PALETTE.cedar)
    for (let i = 0; i < 7; i += 1) {
      v.box(this.frame, 0.04, 0.62 + i * 0.15, -0.22 + (7 - i) * 0.052, 0.045, 0.15, (7 - i) * 0.104, i < 2 ? PALETTE.terracotta : PALETTE.plaster)
    }

    // 10. Soaring seagulls
    for (let i = 0; i < 3; i += 1) {
      const angle = time * 0.12 + i * 2.3
      const x = Math.sin(angle) * (8 + i * 1.5)
      const z = -5 + Math.cos(angle) * 5
      const y = 6.2 + Math.sin(time * 0.4 + i) * 0.18 + i * 0.4
      v.box(undefined, x, y, z, 0.12, 0.1, 0.28, PALETTE.plaster, 0, -angle)
      for (const side of [-1, 1]) {
        v.box(undefined, x + side * 0.22, y + Math.sin(time * 4 + i) * 0.05, z, 0.34, 0.045, 0.14, PALETTE.plaster, 0, -angle, side * Math.sin(time * 4 + i) * 0.18)
      }
    }

    // 11. BBQ smoke & Campfire flames
    for (let i = 0; i < 5; i += 1) {
      const age = (time * 0.4 + i * 0.2) % 1
      v.box(undefined, 10.6 + age * 0.3, 1.05 + age * 1.45, 5.01 + Math.sin(age * 3) * 0.1, 0.11 + age * 0.1, 0.11 + age * 0.1, 0.11 + age * 0.1, '#d8e3dc')
    }
    v.end()
    this.sky.begin()
    const cloudColor = '#fffefa'
    const cloudShadow = '#ebf9fc'
    for (let cloud = 0; cloud < 5; cloud += 1) {
      const baseX = -13 + cloud * 7.8 + Math.sin(time * 0.018 + cloud * 1.4) * 0.8
      const baseY = 7.8 + (cloud % 3) * 0.75
      const baseZ = -11.8 - (cloud % 3) * 2.2
      for (let puff = 0; puff < 4; puff += 1) {
        const py = baseY + (puff === 1 || puff === 2 ? 0.22 : 0)
        this.sky.box(undefined, baseX + puff * 0.62, py, baseZ, 1.05, 0.46 + (puff % 2) * 0.18, 0.75, puff === 0 ? cloudShadow : cloudColor)
      }
    }
    this.sky.end()
  }
}
