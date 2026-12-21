// Adapted from huxint/dsh-team's Tideline Atelier (MIT, see LICENSE).
import {
  DirectionalLight, HemisphereLight, InstancedMesh, Material, Mesh, OrthographicCamera,
  PCFShadowMap, PlaneGeometry, Scene, ShadowMaterial, Texture, Vector3, WebGLRenderer,
  AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Matrix4, PointLight, Points, ShaderMaterial,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { deskStation } from './blueprint'
import { Characters, courtOffset, poses } from './characters'
import { Environment } from './environment'
import type { Daylight } from './daylight.ts'
import { createIsland } from './model'
// Character-free stills derived from the same licensed scene and camera
// extents (the original first-version WebPs contain baked residents and stay
// untouched in this directory as source evidence; they are never displayed).
import wide from './wide-empty.webp'
import tall from './tall-empty.webp'
import wideNight from './wide-empty-night.webp'
import tallNight from './tall-empty-night.webp'

// The transparent fallback stills are rendered from the same camera extents, so
// project() can drive one set of interactive buttons even without a GL context.
const landscape = { width: 42, height: 27, direction: [25, 23, 30], image: wide, night: wideNight }
const portrait = { width: 30, height: 35, direction: [38, 44, 6], image: tall, night: tallNight }
const target = new Vector3(4, 0.63, -0.35)

// The sky stays behind the orbiting camera, including on the static fallback.
function paintSky(root: HTMLElement, light: Daylight) {
  const { morning, night, day, sunArc, moonArc } = light
  const color = (noon: string, sunrise: string, sunset: string, midnight: string) =>
    `#${new Color(morning ? sunrise : sunset).lerp(new Color(noon), day).lerp(new Color(midnight), night).getHexString()}`
  const style = root.style
  style.setProperty('--night', String(night))
  style.setProperty('--gold', String(light.gold))
  style.setProperty('--zenith', color('#a7dff6', '#899cd6', '#776da7', '#09132e'))
  style.setProperty('--horizon', color('#d8f3f9', '#ffd2ae', '#ff9972', '#203d72'))
  style.setProperty('--shore', color('#fff5dc', '#fff1cf', '#ffc88f', '#086078'))
  style.setProperty('--haze', color('#fafff5', '#ffeacc', '#ffb461', '#32749c') + '80')
  for (const [body, arc] of [['sun', sunArc], ['moon', moonArc]] as const) {
    style.setProperty(`--${body}-x`, `${67 + arc * 22}%`)
    style.setProperty(`--${body}-y`, `${26 - Math.sin(arc * Math.PI) * 14}%`)
  }
}

// Draw all the warm halos in one pass, using the actual lamp positions.
function lampHalos(lamps: InstancedMesh) {
  const matrix = new Matrix4()
  const centers = []
  for (let i = 0; i < lamps.count; i++) {
    lamps.getMatrixAt(i, matrix)
    centers.push(...new Vector3().setFromMatrixPosition(matrix).toArray())
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(centers, 3))
  return new Points(geometry, new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { glow: { value: 0 }, size: { value: 1 } },
    vertexShader: `uniform float size;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.z -= 0.012;
        gl_PointSize = size;
      }`,
    fragmentShader: `uniform float glow;
      void main() {
        float light = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0);
        gl_FragColor = vec4(1.0, 0.63, 0.22, glow * pow(light, 3.0));
      }`,
  }))
}

function buildScene(renderer: WebGLRenderer) {
  const scene = new Scene()
  const environment = new Environment()
  const characters = new Characters()
  const island = createIsland([0, 4, 3, 6, 7, 5].map(deskStation))
  const halos = lampHalos(island.lanterns)
  const lamps = [[-4, 3, -4], [4, 5.5, -2], [10, 2.5, 5]].map(([x, y, z]) => {
    const lamp = new PointLight('#ffb45e', 0, 9)
    lamp.position.set(x, y, z)
    return lamp
  })
  scene.add(halos, ...lamps)
  const ambient = new HemisphereLight('#f0fbff', '#ffdbbe', 1.95)
  const sun = new DirectionalLight('#fff4e0', 2.48)
  sun.position.set(-8, 24, 10)
  sun.target.position.copy(target)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 78 })
  sun.shadow.bias = -0.00028
  sun.shadow.normalBias = 0.028
  const floor = new Mesh(new PlaneGeometry(90, 90), new ShadowMaterial({ color: '#14466b', opacity: 0.17 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.set(4, -2.18, 0)
  floor.receiveShadow = true
  scene.add(floor, island.group, characters.voxels.mesh, environment.group, sun, sun.target, ambient)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  // Update shadows with the minute hand, not on every animation frame.
  renderer.shadowMap.needsUpdate = true
  return {
    setDaylight(light: Daylight) {
      const { day, night, gold, sunArc } = light
      environment.setDaylight(light)
      ambient.color.set('#ffd0bb').lerp(new Color('#f0fbff'), day).lerp(new Color('#93baff'), night)
      ambient.groundColor.set('#ffdbbe').lerp(new Color('#867cb1'), night)
      ambient.intensity = 1.95 * day + 1.48 * gold + 0.79 * night
      sun.color.set('#ff9852').lerp(new Color('#fff4e0'), day).lerp(new Color('#80baff'), night)
      sun.intensity = 2.48 * day + 2.15 * gold + 1.03 * night
      sun.position.set(-8 + (sunArc - 0.5) * 34 * (1 - night), 12 + 12 * day + 7 * night, 10)
      for (const lamp of lamps) lamp.intensity = 22 * night + 4 * gold
      halos.visible = night + gold > 0
      halos.material.uniforms.glow.value = night + 0.25 * gold
      renderer.shadowMap.needsUpdate = true
    },
    render(camera: OrthographicCamera, time: number, selected: number, visibleSeats: ReadonlySet<number>) {
      halos.material.uniforms.size.value = 1.7 * renderer.domElement.height * camera.zoom / (2 * camera.top)
      environment.update(time)
      characters.draw(time, selected, visibleSeats)
      renderer.render(scene, camera)
    },
    dispose() {
      const geometries = new Set<BufferGeometry>()
      const materials = new Set<Material>()
      scene.traverse(object => {
        if (!(object instanceof Mesh || object instanceof Points)) return
        if (object instanceof InstancedMesh) object.dispose()
        geometries.add(object.geometry)
        for (const mat of Array.isArray(object.material) ? object.material : [object.material]) materials.add(mat)
      })
      for (const geometry of geometries) geometry.dispose()
      for (const mat of materials) {
        for (const value of Object.values(mat)) if (value instanceof Texture) value.dispose()
        mat.dispose()
      }
      sun.shadow.dispose()
      renderer.dispose()
    },
  }
}

export interface MountStageOptions {
  /** Notified once when the stage enters its static (no-WebGL) fallback. */
  onStaticChange?: (staticMode: boolean) => void
}

export function mountStage(root: HTMLDivElement, image: HTMLDivElement, packet: HTMLSpanElement, options: MountStageOptions = {}) {
  const [dayImage, nightImage] = Array.from(image.querySelectorAll('img'))
  const camera = new OrthographicCamera(-21, 21, 13.5, -13.5, 0.1, 180)
  const canvas = document.createElement('canvas')
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const anchors = poses.map(() => new Vector3())
  let frame = 0, previous = 0, time = 0, width = 0, height = 0, selected = -1
  let visibleSeats: ReadonlySet<number> = new Set()
  let view = landscape
  let visible = true, dirty = true
  let staticNotified = false
  let delivery: { start: number; from: number; to: number } | undefined
  let orbit: OrbitControls | undefined
  let scene: ReturnType<typeof buildScene> | undefined
  let renderer: WebGLRenderer | undefined

  function invalidate() {
    dirty = true
    if (!frame && visible) frame = requestAnimationFrame(tick)
  }

  function reset() {
    camera.position.fromArray(view.direction).normalize().multiplyScalar(48).add(target)
    camera.lookAt(target)
    camera.zoom = 1
    camera.updateProjectionMatrix()
    orbit?.update()
    invalidate()
  }

  function zoom(direction: number) {
    camera.zoom = Math.max(0.72, Math.min(3.2, camera.zoom * 1.16 ** direction))
    camera.updateProjectionMatrix()
    invalidate()
  }

  function resize() {
    width = Math.max(1, root.clientWidth)
    height = Math.max(1, root.clientHeight)
    const next = width / height < 0.92 ? portrait : landscape
    if (next !== view) {
      view = next
      reset()
    }
    const unit = Math.min(width / view.width, height / view.height)
    camera.right = width / (2 * unit)
    camera.left = -camera.right
    camera.top = height / (2 * unit)
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    if (renderer) {
      const ratio = Math.min(Math.max(1.25, devicePixelRatio), 2, Math.sqrt(2_000_000 / (width * height)))
      renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false)
      // ResizeObserver fires after RAF: refill the cleared buffer before paint.
      if (visible && scene) {
        project()
        scene.render(camera, time, selected, visibleSeats)
      }
    } else {
      dayImage.src = view.image
      nightImage.src = view.night
      image.style.width = `${unit * view.width}px`
      image.style.height = `${unit * view.height}px`
    }
    invalidate()
  }

  function project() {
    camera.updateMatrixWorld()
    if (!scene) image.style.transform = `translate(-50%,-50%) scale(${camera.zoom})`
    const pixels = height * camera.zoom / (2 * camera.top)
    const visibleIndexes = [...visibleSeats]
      .filter(index => Number.isInteger(index) && index >= 0 && index < poses.length)
      .sort((a, b) => a - b)
    const buttons = new Map<number, HTMLButtonElement>()
    for (const element of root.querySelectorAll<HTMLButtonElement>('button.home-island__tag[data-seat-index]')) {
      const index = Number(element.getAttribute('data-seat-index'))
      if (Number.isInteger(index) && visibleSeats.has(index)) buttons.set(index, element)
    }
    // Read all widths first so CSS updates can't force layout between labels.
    const widths = new Map<number, number>()
    for (const index of visibleIndexes) {
      const button = buttons.get(index)
      if (button) widths.set(index, button.offsetWidth)
    }
    const tagged: { x: number; y: number; width: number }[] = []
    for (const i of visibleIndexes) {
      const button = buttons.get(i)
      const w = widths.get(i)
      if (!button || w === undefined) continue
      const { position: p } = poses[i]
      const offset = scene && poses[i].motion === 'play' ? courtOffset(time) : 0
      const pt = anchors[i].set(p.x + offset, p.y + 1.07, p.z).project(camera)
      pt.x = (pt.x + 1) * width / 2
      pt.y = (1 - pt.y) * height / 2
      let x = Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, pt.x))
      const above = pt.y - pixels * 1.06 - 6
      let y = above
      for (const prev of tagged.sort((a, b) => b.y - a.y)) {
        const separation = (w + prev.width) / 2 + 5
        if (Math.abs(prev.x - x) >= separation || Math.abs(prev.y - y) >= 29) continue
        // Slide sideways first, keeping the pointer over the actor's head.
        const side = prev.x + (x < prev.x ? -separation : separation)
        if (Math.abs(side - pt.x) <= w / 2 - 10 && side >= w / 2 + 4 && side <= width - w / 2 - 4 &&
          tagged.every(tag => Math.abs(tag.x - side) >= (w + tag.width) / 2 + 5 || Math.abs(tag.y - y) >= 29)) {
          x = side
        } else y = prev.y - 29
      }
      tagged.push({ x, y, width: w })
      button.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`
      button.style.setProperty('--actor-offset', `${Math.round(pt.x - x)}px`)
      button.style.setProperty('--actor-top', `${Math.round(above - y)}px`)
      button.style.setProperty('--actor-hit', `${Math.max(24, pt.y - above + pixels)}px`)
    }
  }

  function tick(now: number) {
    frame = 0
    if (!visible) return
    if (dirty || now - previous >= 1000 / 30 - 1) {
      if (!motion.matches) time += Math.min(0.1, (now - previous) / 1000)
      previous = now
      if (orbit?.autoRotate && !motion.matches) orbit.update()
      if (dirty || scene) project()
      dirty = false
      scene?.render(camera, time, selected, visibleSeats)
      if (delivery) {
        if (!visibleSeats.has(delivery.from) || !visibleSeats.has(delivery.to)) {
          delivery = undefined
          packet.hidden = true
        }
      }
      if (delivery) {
        const a = anchors[delivery.from], b = anchors[delivery.to]
        const t = motion.matches ? 1 : Math.max(0, Math.min(1, (now - delivery.start) / 1450))
        const x = a.x + (b.x - a.x) * t
        const y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * Math.min(height * 0.18, a.y - 15, b.y - 15)
        packet.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${(t - 0.5) * 32}deg)`
        packet.hidden = t >= 1
        if (packet.hidden) delivery = undefined
      }
    }
    if (delivery || (scene && !motion.matches)) frame = requestAnimationFrame(tick)
  }

  function notifyStatic() {
    if (staticNotified) return
    staticNotified = true
    options.onStaticChange?.(true)
  }

  function fallback() {
    orbit?.dispose()
    orbit = undefined
    if (scene) scene.dispose()
    else renderer?.dispose()
    scene = undefined
    renderer = undefined
    canvas.remove()
    delivery = undefined
    packet.hidden = true
    image.hidden = false
    notifyStatic()
    reset()
    resize()
  }

  reset()
  try {
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
    if (context) {
      renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
      scene = buildScene(renderer)
      orbit = new OrbitControls(camera, canvas)
      orbit.target.copy(target)
      orbit.enablePan = false
      orbit.minPolarAngle = 0.28
      orbit.maxPolarAngle = 1.28
      orbit.minZoom = 0.72
      orbit.maxZoom = 3.2
      orbit.rotateSpeed = 0.58
      orbit.zoomSpeed = 0.75
      orbit.autoRotateSpeed = 0.65
      orbit.autoRotate = false
      orbit.update()
      orbit.addEventListener('change', invalidate)
      orbit.addEventListener('start', () => {
        if (orbit && orbit.autoRotate) orbit.autoRotate = false
      })
      root.prepend(canvas)
      canvas.addEventListener('webglcontextlost', fallback)
    }
  } catch {
    fallback()
  }
  if (scene) image.hidden = true
  else if (!staticNotified) fallback()
  resize()
  const sizing = new ResizeObserver(resize)
  sizing.observe(root)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) invalidate()
  })
  visibility.observe(root)
  motion.addEventListener('change', invalidate)
  return {
    reset, zoom,
    isStatic() { return staticNotified },
    setAutoRotate(enabled: boolean) {
      if (!orbit) return
      orbit.autoRotate = Boolean(enabled)
      invalidate()
    },
    setVisibleSeats(next: readonly number[] | ReadonlySet<number>) {
      const normalized = new Set<number>()
      for (const value of next) {
        if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < poses.length) normalized.add(value)
      }
      let changed = normalized.size !== visibleSeats.size
      if (!changed) {
        for (const value of normalized) {
          if (!visibleSeats.has(value)) { changed = true; break }
        }
      }
      if (!changed) return
      visibleSeats = normalized
      if (selected >= 0 && !visibleSeats.has(selected)) selected = -1
      if (delivery && (!visibleSeats.has(delivery.from) || !visibleSeats.has(delivery.to))) {
        delivery = undefined
        packet.hidden = true
      }
      invalidate()
    },
    setDaylight(light: Daylight) {
      paintSky(root, light)
      scene?.setDaylight(light)
      invalidate()
    },
    select(index: number) { selected = Number.isInteger(index) && visibleSeats.has(index) ? index : -1; invalidate() },
    cancelTransfer() {
      if (!delivery) return
      delivery = undefined
      packet.hidden = true
      invalidate()
    },
    send(from: number, to: number) {
      if (!scene) return
      if (!visibleSeats.has(from) || !visibleSeats.has(to)) return
      if (!anchors[from] || !anchors[to] || motion.matches) return
      delivery = { start: performance.now(), from, to }
      invalidate()
    },
    dispose() {
      visible = false
      cancelAnimationFrame(frame)
      sizing.disconnect()
      visibility.disconnect()
      motion.removeEventListener('change', invalidate)
      canvas.removeEventListener('webglcontextlost', fallback)
      orbit?.dispose()
      scene?.dispose()
      renderer?.forceContextLoss()
      canvas.remove()
    },
  }
}
