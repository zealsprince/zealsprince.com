import type { BufferGeometry } from 'three'
import { lerp } from '$/lib/client/math'
import { BufferAttribute, CatmullRomCurve3, Mesh, MeshBasicMaterial, Raycaster, TubeGeometry, Vector3 } from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  HANGERS,
  ISLAND,
  LEDGE_BANDS,
  MOSS_PATCHES,
  RIM_LEDGES,
  RIM_NOTCHES,
  ROOTS,
  SEED,
} from '../dials'
import { seeded } from '../random'

// A crown the crystal and stems grow from, with a broken rim, over a root
// of rock that tapers into a twisted point. Every mass is the hull of
// jittered points, and the crown is a ring of wedges so the rim can have
// ledges and notches a single hull would fill in. `surface` is the crown's
// top, close enough to set things down on.
export function buildIsland() {
  const groundRand = seeded(SEED + 2)
  const ground = (min: number, max: number) => min + groundRand() * (max - min)
  const CROWN_BASE = ISLAND.top - ISLAND.crown
  const RIM_Y = ISLAND.top - ISLAND.crown * 0.5
  const TIP_Y = CROWN_BASE - ISLAND.depth

  const ledges = Array.from({ length: RIM_LEDGES.count }, (_, i) => ({
    angle: (i / RIM_LEDGES.count) * Math.PI * 2 + ground(-0.5, 0.5),
    reach: RIM_LEDGES.reach * ground(0.6, 1.2),
  }))

  const notches = Array.from({ length: RIM_NOTCHES.count }, () => ({
    angle: ground(0, Math.PI * 2),
    depth: RIM_NOTCHES.depth * ground(0.7, 1.2),
  }))

  const wobble = [ground(0, Math.PI * 2), ground(0, Math.PI * 2)]

  // Shortest turn between two angles
  function apart(a: number, b: number) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b))
  }

  /** How far the rim reaches at an angle */
  function rim(angle: number) {
    let k = 1 + 0.06 * Math.sin(3 * angle + wobble[0]) + 0.04 * Math.sin(5 * angle + wobble[1])

    for (const ledge of ledges)
      k += ledge.reach * Math.exp(-((apart(angle, ledge.angle) / RIM_LEDGES.width) ** 2))

    for (const notch of notches)
      k -= notch.depth * Math.exp(-((apart(angle, notch.angle) / RIM_NOTCHES.width) ** 2))

    return ISLAND.radius * k
  }

  function surface(x: number, z: number) {
    const r = Math.min(1, Math.hypot(x, z) / rim(Math.atan2(z, x)))

    return ISLAND.top - ISLAND.crown * 0.5 * r ** 2.2
  }

  function boulder(centre: Vector3, radius: number, squash: number): BufferGeometry {
    const points: Vector3[] = []

    for (let i = 0; i < 26; i++) {
      const a = ground(0, Math.PI * 2)
      const y = ground(-1, 1)
      const r = Math.sqrt(1 - y * y) * radius * ground(0.8, 1.1)

      points.push(new Vector3(centre.x + Math.cos(a) * r, centre.y + y * radius * squash, centre.z + Math.sin(a) * r))
    }

    return new ConvexGeometry(points)
  }

  // One wedge of the crown: its top follows `surface` out to the rim, its
  // underside sits at the crown base, a little ragged
  function wedge(from: number, to: number): BufferGeometry {
    const points: Vector3[] = []

    for (let s = 0; s <= 3; s++) {
      const a = lerp(from, to, s / 3)
      const reach = rim(a)

      for (const f of [0, 0.45, 0.8, 1]) {
        const r = reach * f * (f === 1 ? ground(0.94, 1.04) : 1)
        const x = Math.cos(a) * r
        const z = Math.sin(a) * r

        points.push(new Vector3(x, surface(x, z) + ground(-0.03, 0.04), z))
      }

      // Underside of the wedge, tucked in from the rim
      const under = reach * ground(0.72, 0.88)
      points.push(new Vector3(Math.cos(a) * under, CROWN_BASE - ground(0, 0.1), Math.sin(a) * under))
      points.push(new Vector3(Math.cos(a) * reach * 0.3, CROWN_BASE - ground(0.1, 0.2), Math.sin(a) * reach * 0.3))
    }

    return new ConvexGeometry(points)
  }

  // The root, a stack of masses shrinking and turning as they go down, each
  // pushed a little off the one above so the point comes out crooked
  const tierCentres: Vector3[] = []
  const tierRadii: number[] = []

  function root(): BufferGeometry[] {
    const masses: BufferGeometry[] = []
    const drift = new Vector3()
    const step = ISLAND.depth / ISLAND.tiers

    for (let k = 0; k < ISLAND.tiers; k++) {
      const f = k / ISLAND.tiers
      const radius = ISLAND.radius * 0.78 * (1 - f) ** 1.1 + 0.06
      const y = CROWN_BASE - 0.1 - k * step
      const turn = k * ISLAND.twist

      drift.x += ground(-0.12, 0.12) * f
      drift.z += ground(-0.12, 0.12) * f

      const centre = new Vector3(drift.x, y, drift.z)
      const points: Vector3[] = []

      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + turn + ground(-0.2, 0.2)
        const h = ground(-1, 1)
        const r = radius * Math.sqrt(1 - h * h * 0.6) * ground(0.78, 1.1)

        points.push(new Vector3(centre.x + Math.cos(a) * r, y + h * step * 0.85, centre.z + Math.sin(a) * r))
      }

      tierCentres.push(centre)
      tierRadii.push(radius)
      masses.push(new ConvexGeometry(points))
    }

    // The point itself, off true like everything else
    const last = tierCentres[tierCentres.length - 1]
    const points = [new Vector3(last.x + ground(-0.1, 0.1), TIP_Y, last.z + ground(-0.1, 0.1))]

    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + ground(-0.3, 0.3)
      const r = tierRadii[tierRadii.length - 1] * ground(0.7, 1)

      points.push(new Vector3(last.x + Math.cos(a) * r, last.y - step * 0.3, last.z + Math.sin(a) * r))
    }

    masses.push(new ConvexGeometry(points))

    return masses
  }

  const WEDGES = 14
  const crown = Array.from({ length: WEDGES }, (_, i) => {
    const a = (i / WEDGES) * Math.PI * 2

    // Overlap the neighbours a little so no seam opens between wedges
    return wedge(a - 0.05, a + (Math.PI * 2) / WEDGES + 0.05)
  })

  // Thin slabs sticking out of the side wall under the rim, broken off in
  // places, so the wall reads as layered rock before it becomes the root
  const ledgeSlabs = LEDGE_BANDS.flatMap(depth => Array.from({ length: 12 }, (_, i) => {
    if (groundRand() < 0.3)
      return []

    const from = (i / 12) * Math.PI * 2 + ground(-0.1, 0.1)
    const to = from + (Math.PI * 2) / 12 * ground(0.6, 1)
    const y = CROWN_BASE - depth
    const points: Vector3[] = []

    for (let s = 0; s <= 2; s++) {
      const a = lerp(from, to, s / 2)
      const outer = rim(a) * ground(0.8, 0.9) * (1 - depth * 0.35)
      const inner = outer * 0.75

      for (const r of [inner, outer]) {
        points.push(new Vector3(Math.cos(a) * r, y + ground(0.01, 0.04), Math.sin(a) * r))
        points.push(new Vector3(Math.cos(a) * r, y - ground(0.01, 0.04), Math.sin(a) * r))
      }
    }

    return [new ConvexGeometry(points)]
  }).flat())

  const masses = root()

  // Each face its own shade, lighter where it faces up, so the facets read
  // as stone in the dark rather than one flat silhouette
  function weather(geometry: BufferGeometry): BufferGeometry {
    const normal = geometry.getAttribute('normal')
    const colours = new Float32Array(normal.count * 3)

    for (let i = 0; i < normal.count; i += 3) {
      const shade = ground(0.6, 1.15) * (0.7 + 0.45 * Math.max(0, normal.getY(i)))

      for (let k = 0; k < 9; k++)
        colours[i * 3 + k] = shade
    }

    geometry.setAttribute('color', new BufferAttribute(colours, 3))

    return geometry
  }

  const rockGeometry = weather(mergeGeometries([...crown, ...ledgeSlabs, ...masses]))

  // The hulls only roughly follow `rim`, and the root bulges out past it
  // under a notch, so anything that hangs off the side asks the rock itself:
  // a ray shot in at the axis from outside, at an angle and a height. Each
  // hull is its own target, which lets three throw out the ones a ray
  // misses by their bounding spheres before it looks at a single face.
  const probe = new Raycaster()
  const probeMaterial = new MeshBasicMaterial()
  const crownHulls = crown.map(hull => new Mesh(hull, probeMaterial))
  const rockHulls = [...crownHulls, ...[...ledgeSlabs, ...masses].map(hull => new Mesh(hull, probeMaterial))]
  const PROBE_FROM = ISLAND.radius * 2

  function reachOf(targets: Mesh[], angle: number, y: number) {
    const out = new Vector3(Math.cos(angle), 0, Math.sin(angle))

    probe.set(out.clone().multiplyScalar(PROBE_FROM).setY(y), out.negate())

    const hit = probe.intersectObjects(targets, false)[0]

    return hit ? PROBE_FROM - hit.distance : 0
  }

  /** How far out the rock reaches at an angle and a height */
  function wall(angle: number, y: number) {
    return reachOf(rockHulls, angle, y)
  }

  // The crown's real edge all the way round, sampled once. The grass asks
  // this for thousands of blades, far too many to shoot a ray each.
  const LIP_STEPS = 128
  const lipTable = Array.from({ length: LIP_STEPS }, (_, i) => {
    const a = (i / LIP_STEPS) * Math.PI * 2

    return Math.max(...[0.03, 0.09, 0.16].map(drop => reachOf(crownHulls, a, RIM_Y - drop)))
  })

  /** How far out the crown's edge really is at an angle */
  function lip(angle: number) {
    const at = (((angle / (Math.PI * 2)) % 1) + 1) % 1 * LIP_STEPS
    const i = Math.floor(at) % LIP_STEPS

    return lerp(lipTable[i], lipTable[(i + 1) % LIP_STEPS], at - Math.floor(at))
  }

  // How far out the root reaches at a height, for setting things beside it
  function rootRadius(y: number) {
    let best = 0

    tierCentres.forEach((centre, k) => {
      if (Math.abs(centre.y - y) < ISLAND.depth / ISLAND.tiers)
        best = Math.max(best, tierRadii[k])
    })

    return best
  }

  // Stones and shards hanging under and beside the island, each drifting on
  // its own. Built where they hang, so the rock shader's heights still apply.
  const hangers = Array.from({ length: HANGERS }, (_, i) => {
    const a = (i / HANGERS) * Math.PI * 2 + ground(-0.4, 0.4)
    const y = lerp(CROWN_BASE - 0.2, TIP_Y + 0.5, ground(0, 1))
    const r = rootRadius(y) + ground(0.15, 0.45)
    const shard = i % 2 === 1
    const size = shard ? ground(0.05, 0.09) : ground(0.06, 0.14)
    const at = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r)

    return {
      geometry: weather(boulder(at, size, shard ? 2.4 : 0.8)),
      phase: ground(0, Math.PI * 2),
      speed: ground(0.3, 0.6),
    }
  })

  // Roots: a few hang from the underside, a few spill over the rim
  const roots: BufferGeometry[] = []

  function hang(start: Vector3, out: Vector3, length: number) {
    const points = [start]

    for (let k = 1; k <= 4; k++) {
      const f = k / 4

      points.push(start.clone()
        .addScaledVector(out, length * 0.35 * f)
        .add(new Vector3(ground(-0.06, 0.06), -length * f, ground(-0.06, 0.06))))
    }

    roots.push(new TubeGeometry(new CatmullRomCurve3(points), 10, ground(0.008, 0.016), 3, false))
  }

  for (let i = 0; i < ROOTS.under; i++) {
    const k = 1 + Math.floor(groundRand() * (ISLAND.tiers - 2))
    const a = ground(0, Math.PI * 2)
    const out = new Vector3(Math.cos(a), 0, Math.sin(a))
    const start = tierCentres[k].clone().addScaledVector(out, tierRadii[k] * 0.85)

    hang(start, out, ground(0.4, 0.9))
  }

  for (let i = 0; i < ROOTS.rim; i++) {
    const a = ground(0, Math.PI * 2)
    const out = new Vector3(Math.cos(a), 0, Math.sin(a))
    const start = out.clone().multiplyScalar(rim(a) * 0.97)
    start.y = CROWN_BASE + 0.05

    hang(start, out, ground(0.3, 0.6))
  }

  const rootGeometry = mergeGeometries(roots)

  // Where moss and long strands spill over the rim
  const spills = Array.from({ length: MOSS_PATCHES }, () => ground(0, Math.PI * 2))

  return {
    ground,
    groundRand,
    CROWN_BASE,
    RIM_Y,
    TIP_Y,
    notches,
    rim,
    lip,
    wall,
    surface,
    boulder,
    weather,
    rockGeometry,
    tierCentres,
    tierRadii,
    hangers,
    rootGeometry,
    spills,
  }
}

export type Island = ReturnType<typeof buildIsland>
