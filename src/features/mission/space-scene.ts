/**
 * 3D 空间场景：真实 Three.js 动态工位。
 *
 * - 工位由真实 TeamMember 动态创建/移除，根在中央/后方，子成员按稳定座位表排布；
 * - 不预置固定角色或“幽灵”成员；
 * - 渲染循环按需启动（只有运行中成员或选中高亮需要持续动画时才继续），
 *   窗口失焦、页面不可见、prefers-reduced-motion 时暂停；
 * - 销毁时释放 RAF、OrbitControls、ResizeObserver、事件监听、几何体、材质、渲染器。
 */
import {
  BoxGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  RingGeometry,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { TeamMember, TeamMemberStatus } from '../../../shared/team-contract.ts'
import { assignSeats, memberStatusLabel } from './mission-model.ts'

export interface SpaceSceneOptions {
  container: HTMLElement
  canvas: HTMLCanvasElement
  labelsLayer: HTMLElement
  onSelectMember: (memberRef: string) => void
  onFail: () => void
}

export interface SpaceSceneController {
  update: (members: readonly TeamMember[], selectedRef: string | null) => void
  dispose: () => void
}

interface Palette {
  foreground: string
  mutedForeground: string
  primary: string
  destructive: string
}

function readPalette(el: HTMLElement): Palette {
  const style = getComputedStyle(el)
  const read = (name: string, fallbackName: string, fallback: string): string =>
    style.getPropertyValue(name).trim() || style.getPropertyValue(fallbackName).trim() || fallback
  return {
    foreground: read('--m-foreground', '--foreground', '#8a8f98'),
    mutedForeground: read('--m-muted-fg', '--muted-foreground', '#7a7f88'),
    primary: read('--m-primary', '--primary', '#c2410c'),
    destructive: read('--m-destructive', '--destructive', '#dc2626'),
  }
}

interface Station {
  member: TeamMember
  group: Group
  avatar: Group
  torso: Mesh
  screen: Mesh
  ring: Mesh
  beacon: Mesh
  label: HTMLButtonElement
  phase: number
  selected: boolean
}

function hashPhase(value: string): number {
  let hash = 0
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 100000
  }
  return (hash / 100000) * Math.PI * 2
}

function statusClass(status: TeamMemberStatus): string {
  return status === 'running'
    ? 'is-running'
    : status === 'error'
      ? 'is-error'
      : status === 'idle'
        ? 'is-idle'
        : 'is-muted'
}

/**
 * 返回 null 表示浏览器没有 WebGL2 或渲染器创建失败（调用方应回退平面成员卡）。
 * 运行期上下文丢失或渲染异常会先自行释放再调用 onFail。
 */
export function createSpaceScene(options: SpaceSceneOptions): SpaceSceneController | null {
  const { container, canvas, labelsLayer, onSelectMember, onFail } = options
  if (typeof window === 'undefined' || typeof document === 'undefined') return null

  let context: WebGL2RenderingContext | null = null
  try {
    context = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    })
  } catch {
    context = null
  }
  if (!context) return null

  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true, powerPreference: 'low-power' })
  } catch {
    return null
  }

  const palette = readPalette(container)
  const scene = new Scene()
  const camera = new PerspectiveCamera(42, 1, 0.1, 80)
  camera.position.set(0, 7.6, 12.4)

  const disposables: { dispose: () => void }[] = []
  const trackGeometry = <T extends BufferGeometry>(geometry: T): T => {
    disposables.push(geometry)
    return geometry
  }
  const trackMaterial = <T extends Material>(material: T): T => {
    disposables.push(material)
    return material
  }

  const geometries = {
    deskTop: trackGeometry(new BoxGeometry(1.55, 0.08, 0.82)),
    deskLeg: trackGeometry(new BoxGeometry(0.09, 0.72, 0.09)),
    monitorBase: trackGeometry(new BoxGeometry(0.32, 0.04, 0.22)),
    monitorStem: trackGeometry(new BoxGeometry(0.06, 0.24, 0.06)),
    monitorScreen: trackGeometry(new BoxGeometry(0.74, 0.44, 0.05)),
    pedestal: trackGeometry(new CylinderGeometry(0.34, 0.4, 0.07, 20)),
    torso: trackGeometry(new CylinderGeometry(0.19, 0.3, 0.62, 14)),
    head: trackGeometry(new SphereGeometry(0.2, 18, 12)),
    ring: trackGeometry(new RingGeometry(0.52, 0.63, 36)),
    beacon: trackGeometry(new ConeGeometry(0.11, 0.24, 8)),
    floor: trackGeometry(new CircleGeometry(16, 56)),
  }

  const materials = {
    deskTop: trackMaterial(
      new MeshStandardMaterial({
        color: new Color(palette.foreground),
        transparent: true,
        opacity: 0.2,
        roughness: 0.8,
        metalness: 0.05,
      }),
    ),
    deskLeg: trackMaterial(
      new MeshStandardMaterial({
        color: new Color(palette.foreground),
        transparent: true,
        opacity: 0.13,
        roughness: 0.85,
      }),
    ),
    frame: trackMaterial(
      new MeshStandardMaterial({
        color: new Color(palette.foreground),
        transparent: true,
        opacity: 0.3,
        roughness: 0.6,
        metalness: 0.2,
      }),
    ),
    head: trackMaterial(new MeshStandardMaterial({ color: new Color(palette.mutedForeground), roughness: 0.7 })),
    idleBody: trackMaterial(
      new MeshStandardMaterial({
        color: new Color(palette.foreground),
        transparent: true,
        opacity: 0.34,
        roughness: 0.75,
      }),
    ),
    doneBody: trackMaterial(
      new MeshStandardMaterial({
        color: new Color(palette.mutedForeground),
        transparent: true,
        opacity: 0.62,
        roughness: 0.8,
      }),
    ),
    mutedBody: trackMaterial(
      new MeshStandardMaterial({
        color: new Color(palette.mutedForeground),
        transparent: true,
        opacity: 0.32,
        roughness: 0.85,
      }),
    ),
    runningBody: trackMaterial(
      new MeshStandardMaterial({ color: new Color(palette.primary), roughness: 0.5, metalness: 0.1 }),
    ),
    errorBody: trackMaterial(new MeshStandardMaterial({ color: new Color(palette.destructive), roughness: 0.55 })),
    screenIdle: trackMaterial(
      new MeshStandardMaterial({
        color: new Color(palette.foreground),
        transparent: true,
        opacity: 0.16,
        roughness: 0.5,
      }),
    ),
    screenRunning: trackMaterial(new MeshStandardMaterial({ color: new Color(palette.primary), roughness: 0.45 })),
    screenError: trackMaterial(new MeshStandardMaterial({ color: new Color(palette.destructive), roughness: 0.45 })),
    beacon: trackMaterial(new MeshStandardMaterial({ color: new Color(palette.primary), roughness: 0.4 })),
    ring: trackMaterial(
      new MeshBasicMaterial({
        color: new Color(palette.primary),
        transparent: true,
        opacity: 0.9,
        side: DoubleSide,
        depthWrite: false,
      }),
    ),
    floor: trackMaterial(
      new MeshStandardMaterial({
        color: new Color(palette.foreground),
        transparent: true,
        opacity: 0.045,
        roughness: 1,
      }),
    ),
  }

  // 地面：一块低对比圆盘，不提供任何虚假业务含义。
  const floor = new Mesh(geometries.floor, materials.floor)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.02
  floor.userData.missionFloor = true
  scene.add(floor)

  const hemi = new HemisphereLight(0xffffff, 0x333333, 1.7)
  hemi.position.set(0, 6, 0)
  scene.add(hemi)
  const keyLight = new DirectionalLight(0xffffff, 1.35)
  keyLight.position.set(5, 9, 7)
  scene.add(keyLight)

  let controls: OrbitControls
  try {
    controls = new OrbitControls(camera, canvas)
  } catch {
    renderer.dispose()
    return null
  }
  controls.target.set(0, 0.55, 0.5)
  controls.enablePan = false
  controls.enableDamping = false
  controls.minDistance = 5.5
  controls.maxDistance = 30
  controls.minPolarAngle = 0.35
  controls.maxPolarAngle = 1.4
  controls.rotateSpeed = 0.62
  controls.zoomSpeed = 0.75
  controls.update()

  const stations = new Map<string, Station>()
  let selectedRef: string | null = null
  let disposed = false
  let raf = 0
  let lastRender = 0
  let focused = true
  let pageVisible = document.visibilityState !== 'hidden'
  let runningCount = 0
  const motionQuery =
    typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
  let reducedMotion = motionQuery?.matches ?? false

  function applyMaterialState(station: Station): void {
    const { member } = station
    const failedOutcome = member.lastOutcome === 'error' && member.status !== 'running'
    if (member.status === 'running') {
      station.torso.material = materials.runningBody
      station.screen.material = materials.screenRunning
    } else if (member.status === 'error' || failedOutcome) {
      station.torso.material = materials.errorBody
      station.screen.material = materials.screenError
    } else if (member.status === 'finished' || member.status === 'stopped') {
      station.torso.material = materials.doneBody
      station.screen.material = materials.screenIdle
    } else if (member.status === 'idle') {
      station.torso.material = materials.idleBody
      station.screen.material = materials.screenIdle
    } else {
      station.torso.material = materials.mutedBody
      station.screen.material = materials.screenIdle
    }
    station.beacon.visible = member.status === 'running'
    station.ring.visible = station.selected
  }

  function syncStationVisual(station: Station, member: TeamMember, isRoot: boolean, selected: boolean): void {
    station.member = member
    station.selected = selected
    applyMaterialState(station)
    const rootSuffix = isRoot ? ' · 根' : ''
    station.label.textContent = `${member.displayName} · ${member.roleLabel}${rootSuffix}`
    station.label.className = `mission-seat-label ${statusClass(member.status)}${isRoot ? ' is-root' : ''}${selected ? ' is-selected' : ''}`
    station.label.setAttribute('aria-pressed', selected ? 'true' : 'false')
    station.label.setAttribute(
      'aria-label',
      `选择成员：${member.displayName}，${member.roleLabel}${isRoot ? '，根成员' : ''}，${memberStatusLabel(member.status)}`,
    )
    station.label.dataset.memberRef = member.memberRef
  }

  function buildStation(member: TeamMember): Station {
    const isRoot = member.sessionKind === 'root'
    const group = new Group()
    group.userData.memberRef = member.memberRef
    group.scale.setScalar(isRoot ? 1.22 : 1)

    const desk = new Group()
    const deskTop = new Mesh(geometries.deskTop, materials.deskTop)
    deskTop.position.set(0, 0.78, -0.48)
    const legLeft = new Mesh(geometries.deskLeg, materials.deskLeg)
    legLeft.position.set(-0.62, 0.4, -0.48)
    const legRight = new Mesh(geometries.deskLeg, materials.deskLeg)
    legRight.position.set(0.62, 0.4, -0.48)
    const monitorBase = new Mesh(geometries.monitorBase, materials.frame)
    monitorBase.position.set(0, 0.84, -0.52)
    const monitorStem = new Mesh(geometries.monitorStem, materials.frame)
    monitorStem.position.set(0, 0.98, -0.56)
    const screen = new Mesh(geometries.monitorScreen, materials.screenIdle)
    screen.position.set(0, 1.28, -0.58)
    screen.rotation.x = -0.08
    desk.add(deskTop, legLeft, legRight, monitorBase, monitorStem, screen)

    const avatar = new Group()
    const pedestal = new Mesh(geometries.pedestal, materials.frame)
    pedestal.position.y = 0.05
    const torso = new Mesh(geometries.torso, materials.idleBody)
    torso.position.y = 0.43
    const head = new Mesh(geometries.head, materials.head)
    head.position.y = 0.93
    avatar.add(pedestal, torso, head)

    const ring = new Mesh(geometries.ring, materials.ring)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.035
    ring.visible = false

    const beacon = new Mesh(geometries.beacon, materials.beacon)
    beacon.position.y = 1.68
    beacon.visible = false

    group.add(desk, avatar, ring, beacon)
    scene.add(group)

    const label = document.createElement('button')
    label.type = 'button'
    label.addEventListener('click', (event) => {
      event.stopPropagation()
      onSelectMember(member.memberRef)
    })
    labelsLayer.appendChild(label)

    const station: Station = {
      member,
      group,
      avatar,
      torso,
      screen,
      ring,
      beacon,
      label,
      phase: hashPhase(member.memberRef),
      selected: false,
    }
    syncStationVisual(station, member, isRoot, selectedRef === member.memberRef)
    return station
  }

  function update(members: readonly TeamMember[], nextSelectedRef: string | null): void {
    if (disposed) return
    selectedRef = nextSelectedRef
    runningCount = members.filter((member) => member.status === 'running').length
    const seatMap = new Map(assignSeats(members).map((seat) => [seat.memberRef, seat]))
    const wanted = new Set(members.map((member) => member.memberRef))
    for (const [ref, station] of [...stations]) {
      if (!wanted.has(ref)) {
        scene.remove(station.group)
        station.label.remove()
        stations.delete(ref)
      }
    }
    for (const member of members) {
      let station = stations.get(member.memberRef)
      if (!station) {
        station = buildStation(member)
        stations.set(member.memberRef, station)
      }
      const seat = seatMap.get(member.memberRef)
      if (seat) station.group.position.set(seat.x, 0, seat.z)
      syncStationVisual(station, member, member.sessionKind === 'root', selectedRef === member.memberRef)
    }
    requestRender()
  }

  function size(): { width: number; height: number } {
    return {
      width: Math.max(1, Math.round(container.clientWidth || canvas.clientWidth || 640)),
      height: Math.max(1, Math.round(container.clientHeight || canvas.clientHeight || 420)),
    }
  }

  function tick(now: number): void {
    raf = 0
    if (disposed || !focused || !pageVisible) return
    if (now - lastRender < 31) {
      // 30fps 上限：还没到下一帧时间就继续排一帧。
      raf = window.requestAnimationFrame(tick)
      return
    }
    lastRender = now
    render(now)
    if (!disposed && shouldAnimate()) raf = window.requestAnimationFrame(tick)
  }

  function requestRender(): void {
    if (disposed || raf !== 0 || !focused || !pageVisible) return
    raf = window.requestAnimationFrame(tick)
  }

  function clearRaf(): void {
    if (raf !== 0) {
      window.cancelAnimationFrame(raf)
      raf = 0
    }
  }

  function resize(): void {
    if (disposed) return
    const { width, height } = size()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    requestRender()
  }

  const projected = new Vector3()
  function syncLabels(): void {
    const { width, height } = size()
    for (const station of stations.values()) {
      const isRoot = station.member.sessionKind === 'root'
      const position = station.group.position
      projected.set(position.x, isRoot ? 2.8 : 2.2, position.z)
      projected.project(camera)
      const x = (projected.x * 0.5 + 0.5) * width
      const y = (-projected.y * 0.5 + 0.5) * height
      if (projected.z >= 1 || x < -90 || x > width + 90 || y < -50 || y > height + 90) {
        station.label.style.display = 'none'
        continue
      }
      station.label.style.display = ''
      station.label.style.transform = `translate(-50%, -100%) translate(${Math.round(x)}px, ${Math.round(y)}px)`
    }
  }

  function shouldAnimate(): boolean {
    if (reducedMotion || !focused || !pageVisible) return false
    return runningCount > 0 || (selectedRef !== null && stations.has(selectedRef))
  }

  function animate(now: number): void {
    if (reducedMotion) return
    const seconds = now / 1000
    for (const station of stations.values()) {
      if (station.member.status === 'running') {
        station.avatar.position.y = Math.sin(seconds * 2.1 + station.phase) * 0.045
        station.beacon.rotation.y = seconds * 2.4
      } else if (station.avatar.position.y !== 0) {
        station.avatar.position.y = 0
      }
      if (station.selected) {
        station.ring.rotation.z = seconds * 0.7
        station.ring.scale.setScalar(1 + Math.sin(seconds * 3.2) * 0.05)
      } else {
        station.ring.scale.setScalar(1)
      }
    }
  }

  function render(now: number): void {
    if (disposed) return
    animate(now)
    try {
      renderer.render(scene, camera)
    } catch {
      fail()
      return
    }
    syncLabels()
  }

  function onControlsChange(): void {
    requestRender()
  }
  controls.addEventListener('change', onControlsChange)

  const raycaster = new Raycaster()
  const pointer = new Vector2()
  let downX = 0
  let downY = 0
  function findMemberRef(object: Object3D | null): string | null {
    let cursor: Object3D | null = object
    while (cursor) {
      const ref = cursor.userData?.memberRef
      if (typeof ref === 'string') return ref
      cursor = cursor.parent
    }
    return null
  }
  function onPointerDown(event: PointerEvent): void {
    downX = event.clientX
    downY = event.clientY
  }
  function onPointerUp(event: PointerEvent): void {
    if (event.button !== 0) return
    if (Math.abs(event.clientX - downX) > 6 || Math.abs(event.clientY - downY) > 6) return
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return
    pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointer, camera)
    const roots: Object3D[] = []
    for (const station of stations.values()) roots.push(station.group)
    const hits = raycaster.intersectObjects(roots, true)
    for (const hit of hits) {
      if (hit.object.userData?.missionFloor === true) continue
      const ref = findMemberRef(hit.object)
      if (ref) {
        onSelectMember(ref)
        return
      }
    }
  }
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointerup', onPointerUp)

  function onBlur(): void {
    focused = false
    clearRaf()
  }
  function onFocus(): void {
    focused = true
    lastRender = 0
    requestRender()
  }
  function onVisibility(): void {
    pageVisible = document.visibilityState !== 'hidden'
    if (!pageVisible) clearRaf()
    else {
      lastRender = 0
      requestRender()
    }
  }
  function onMotionChange(event: MediaQueryListEvent): void {
    reducedMotion = event.matches
    if (reducedMotion) {
      for (const station of stations.values()) {
        station.avatar.position.y = 0
        station.ring.scale.setScalar(1)
      }
      clearRaf()
      render(performance.now())
    } else {
      requestRender()
    }
  }
  function onContextLost(event: Event): void {
    event.preventDefault()
    fail()
  }
  window.addEventListener('blur', onBlur)
  window.addEventListener('focus', onFocus)
  document.addEventListener('visibilitychange', onVisibility)
  motionQuery?.addEventListener('change', onMotionChange)
  canvas.addEventListener('webglcontextlost', onContextLost)

  const resizeObserver = new ResizeObserver(() => resize())
  resizeObserver.observe(container)

  function cleanup(): void {
    if (disposed) return
    disposed = true
    clearRaf()
    resizeObserver.disconnect()
    window.removeEventListener('blur', onBlur)
    window.removeEventListener('focus', onFocus)
    document.removeEventListener('visibilitychange', onVisibility)
    motionQuery?.removeEventListener('change', onMotionChange)
    canvas.removeEventListener('webglcontextlost', onContextLost)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointerup', onPointerUp)
    controls.removeEventListener('change', onControlsChange)
    controls.dispose()
    for (const station of stations.values()) station.label.remove()
    stations.clear()
    for (const disposable of disposables) {
      try {
        disposable.dispose()
      } catch {
        // 个别 GPU 资源已在上下文丢失时释放，逐个容错继续清理其余资源。
      }
    }
    disposables.length = 0
    scene.clear()
    try {
      renderer.dispose()
    } catch {
      // 上下文丢失后的 dispose 可能抛错；资源已标记释放。
    }
  }

  function fail(): void {
    if (disposed) return
    cleanup()
    onFail()
  }

  const controller: SpaceSceneController = {
    update,
    dispose: cleanup,
  }

  resize()
  return controller
}
