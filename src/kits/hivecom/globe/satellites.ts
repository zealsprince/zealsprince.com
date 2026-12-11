import type { GlobeInstance } from 'globe.gl'
import type { PerspectiveCamera } from 'three'
import { Vector3 } from 'three'

/**
 * The fact satellites, which hivecom.net doesn't have: points on their own
 * orbits around the globe, drawn on a 2D canvas over globe.gl's with a trail
 * and a tether to the ground below. Orbits are in camera space, so dragging
 * the globe turns the land under them and leaves them where they are.
 */
export interface Orbit {
  /** In globe radii */
  radius: number
  /** Inclination in radians. Negative tips the near side of the orbit up. */
  tilt: number
  /** Turn of the orbit plane about the view axis, in radians */
  roll: number
  /** Radians a second, the sign is the direction */
  speed: number
  /** Where it starts, and where it stays without motion */
  phase: number
}

export interface Satellite {
  x: number
  y: number
  /** In front of the globe, behind it but clear of the disc, or behind the disc */
  side: 'front' | 'back' | 'hidden'
}

export interface Disc {
  cx: number
  cy: number
  radius: number
}

export interface SatelliteOptions {
  orbits: Orbit[]
  /** Squeezes every orbit towards the surface, 1 leaves them as given */
  spread?: () => number
  reduced?: boolean
  /** Fires an arc out of the ground below a satellite */
  fire: (lat: number, lng: number) => void
  /** Satellite positions and the globe's disc in CSS pixels, every frame */
  onFrame: (satellites: Satellite[], disc: Disc) => void
}

const TRAIL = 0.9
const TRAIL_POINTS = 18
// How fast a focused satellite swings round to the front, radians a second
const SWING = 3

export function mountSatellites(globe: GlobeInstance, canvas: HTMLCanvasElement, options: SatelliteOptions) {
  const { orbits, spread = () => 1, reduced = false, fire, onFrame } = options

  const context = canvas.getContext('2d')
  const camera = globe.camera() as PerspectiveCamera
  const globeRadius = globe.getGlobeRadius()

  const phases = orbits.map(orbit => orbit.phase)
  const satellites: Satellite[] = orbits.map(() => ({ x: 0, y: 0, side: 'hidden' }))
  const disc: Disc = { cx: 0, cy: 0, radius: 0 }

  let held = -1
  // The ground a held satellite fired at. The tether stays on it while the
  // globe turns, instead of sliding off to whatever is under the satellite.
  let anchor: { lat: number, lng: number } | null = null
  let target: number | null = null
  let firePending = false
  let width = 0
  let height = 0
  let frame = 0
  let last = 0
  let color = '#a7fc2f'

  // Camera basis, read again every frame since OrbitControls moves it
  const right = new Vector3()
  const up = new Vector3()
  const back = new Vector3()
  const world = new Vector3()
  const screen = new Vector3()
  const ground = new Vector3()

  function basis() {
    camera.updateMatrixWorld()

    const m = camera.matrixWorld.elements

    right.set(m[0], m[1], m[2]).normalize()
    up.set(m[4], m[5], m[6]).normalize()
    back.set(m[8], m[9], m[10]).normalize()
  }

  // A point on an orbit, in world units around the globe's centre
  function orbitPoint(orbit: Orbit, phi: number, out: Vector3) {
    const reach = 1 + (orbit.radius - 1) * spread()
    const x0 = Math.cos(phi) * reach
    const z0 = Math.sin(phi) * reach
    const y1 = -z0 * Math.sin(orbit.tilt)
    const z1 = z0 * Math.cos(orbit.tilt)
    const cr = Math.cos(orbit.roll)
    const sr = Math.sin(orbit.roll)
    const x = x0 * cr - y1 * sr
    const y = x0 * sr + y1 * cr

    return out
      .set(0, 0, 0)
      .addScaledVector(right, x * globeRadius)
      .addScaledVector(up, y * globeRadius)
      .addScaledVector(back, z1 * globeRadius)
  }

  function toScreen(point: Vector3) {
    screen.copy(point).project(camera)

    return { x: ((screen.x + 1) / 2) * width, y: ((1 - screen.y) / 2) * height }
  }

  // Does the sight line from the camera hit the sphere before the point?
  function occluded(point: Vector3) {
    const c = camera.position
    const dx = point.x - c.x
    const dy = point.y - c.y
    const dz = point.z - c.z
    const a = dx * dx + dy * dy + dz * dz
    const b = 2 * (c.x * dx + c.y * dy + c.z * dz)
    const k = c.x * c.x + c.y * c.y + c.z * c.z - globeRadius * globeRadius
    const d = b * b - 4 * a * k

    if (d <= 0)
      return false

    const t = (-b - Math.sqrt(d)) / (2 * a)

    return t > 0 && t < 1
  }

  function behind(point: Vector3) {
    return point.dot(camera.position) < 0
  }

  // The globe's outline on screen, for placing cards around it
  function measureDisc() {
    const centre = toScreen(world.set(0, 0, 0))
    const distance = camera.position.length()
    const angle = Math.asin(Math.min(1, globeRadius / distance))
    const fov = (camera.fov * Math.PI) / 180

    disc.cx = centre.x
    disc.cy = centre.y
    disc.radius = (height / 2) * (Math.tan(angle) / Math.tan(fov / 2))
  }

  // ── Frame ──
  function draw() {
    if (!context)
      return

    basis()
    measureDisc()

    context.clearRect(0, 0, width, height)
    context.lineCap = 'round'
    context.strokeStyle = color

    for (let s = 0; s < orbits.length; s++) {
      const orbit = orbits[s]
      const phi = phases[s]
      const trailward = orbit.speed >= 0 ? -1 : 1

      // The trail, fading out behind it along the orbit
      context.lineWidth = 1

      let previous: { x: number, y: number } | null = null

      for (let k = 0; k <= TRAIL_POINTS; k++) {
        orbitPoint(orbit, phi + (trailward * TRAIL * k) / TRAIL_POINTS, world)

        const shown = !occluded(world)
        const dim = behind(world) ? 0.5 : 1
        const point = toScreen(world)

        if (shown && previous) {
          context.globalAlpha = 0.28 * (1 - k / TRAIL_POINTS) * dim
          context.beginPath()
          context.moveTo(previous.x, previous.y)
          context.lineTo(point.x, point.y)
          context.stroke()
        }

        previous = shown ? point : null
      }

      // Where it is now, and the tether down to the surface below it
      orbitPoint(orbit, phi, world)

      const point = toScreen(world)
      const state = satellites[s]

      state.x = point.x
      state.y = point.y
      state.side = occluded(world) ? 'hidden' : behind(world) ? 'back' : 'front'

      if (state.side !== 'front')
        continue

      const active = s === held

      if (active && anchor) {
        const { x, y, z } = globe.getCoords(anchor.lat, anchor.lng, 0)

        ground.set(x, y, z)

        // Turned past the horizon, so there is nothing left to point at
        if (ground.dot(camera.position) < globeRadius * globeRadius)
          continue
      }
      else {
        ground.copy(world).setLength(globeRadius)
      }

      const foot = toScreen(ground)

      context.globalAlpha = active ? 0.9 : 0.2
      context.lineWidth = active ? 1.4 : 1
      context.setLineDash(active ? [] : [2, 4])
      context.beginPath()
      context.moveTo(point.x, point.y)
      context.lineTo(foot.x, foot.y)
      context.stroke()
      context.setLineDash([])

      if (active) {
        context.globalAlpha = 1
        context.fillStyle = color
        context.beginPath()
        context.arc(foot.x, foot.y, 2.5, 0, Math.PI * 2)
        context.fill()
      }
    }

    context.globalAlpha = 1
    onFrame(satellites, disc)
  }

  // ── Motion ──
  function towards(from: number, to: number) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from))
  }

  function fireFrom(s: number) {
    basis()
    orbitPoint(orbits[s], phases[s], ground)
    ground.setLength(globeRadius)

    const { lat, lng } = globe.toGeoCoords(ground)

    anchor = { lat, lng }
    fire(lat, lng)
  }

  function step(dt: number) {
    for (let s = 0; s < orbits.length; s++) {
      if (s !== held) {
        phases[s] += orbits[s].speed * dt
        continue
      }

      if (target === null)
        continue

      const delta = towards(phases[s], target)

      phases[s] += Math.sign(delta) * Math.min(Math.abs(delta), Math.max(0.2, Math.abs(delta) * SWING) * dt)

      if (Math.abs(delta) < 0.01) {
        phases[s] = target
        target = null

        if (firePending) {
          firePending = false
          fireFrom(s)
        }
      }
    }
  }

  function loop(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000)

    last = now

    if (!reduced)
      step(dt)

    draw()
    frame = requestAnimationFrame(loop)
  }

  // Follows the globe, which keeps rendering under reduced motion too while
  // the camera settles, so this runs either way and only the orbits freeze
  function play() {
    if (frame)
      return

    last = performance.now()
    frame = requestAnimationFrame(loop)
  }

  function pause() {
    cancelAnimationFrame(frame)
    frame = 0
  }

  // ── Sizing and theme ──
  function resize() {
    const rect = canvas.getBoundingClientRect()
    const ratio = Math.min(window.devicePixelRatio || 1, 2)

    width = rect.width
    height = rect.height
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    context?.setTransform(ratio, 0, 0, ratio, 0, 0)
    color = getComputedStyle(canvas).getPropertyValue('--hc-orb').trim() || color

    draw()
  }

  const resizer = new ResizeObserver(resize)
  resizer.observe(canvas)

  const themer = new MutationObserver(resize)
  themer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

  resize()
  play()

  // ── Holding ──
  /**
   * Stops a satellite, brightens its tether and fires an arc from the land
   * under it. With `front` it first swings round to the near side.
   */
  function activate(index: number, front = false) {
    if (index < 0 || index >= orbits.length)
      return

    held = index
    anchor = null
    target = null
    firePending = false

    // The near side of every orbit is at a quarter turn
    if (front && Math.abs(towards(phases[index], Math.PI / 2)) > 0.01) {
      if (reduced) {
        phases[index] = Math.PI / 2
      }
      else {
        target = Math.PI / 2
        firePending = true
        return
      }
    }

    fireFrom(index)
  }

  function release() {
    held = -1
    anchor = null
    target = null
    firePending = false

    if (reduced)
      orbits.forEach((orbit, s) => phases[s] = orbit.phase)
  }

  function stop() {
    pause()
    resizer.disconnect()
    themer.disconnect()
  }

  return { activate, release, play, pause, stop }
}
