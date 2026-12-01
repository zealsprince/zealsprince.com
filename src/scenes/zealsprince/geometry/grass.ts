import type { Crystal } from './crystal'
import type { Flora } from './flora'
import type { Island } from './island'
import { lerp } from '$/lib/client/math'
import { CylinderGeometry, Euler, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  BARE,
  BUSHES,
  CONTACT,
  FERNS,
  FRINGE,
  GAPS,
  GRASS,
  GRASS_CLEAR,
  GRASS_VARY,
  MOWN,
  MUSHROOMS,
  PEBBLES,
  PETAL_TONES,
  RIM_GRASS,
  RIM_TUFTS,
  ROSETTES,
  SEED,
  SEED_STALKS,
  TALL_TUFTS,
  TINY_FLOWERS,
  TURF,
} from '../dials'
import { seeded } from '../random'
import { UP, X_AXIS } from './space'

// Half the width of a tiny flower's stalk, in rig units
const TINY_STALK = 0.004

// Every blade is an instance of one tapered strip. The shader bends its
// spine as a quadratic curve from root to tip and blows it about, so the
// CPU only decides where blades grow, how they lean and how dark they sit.
export function buildGrass(island: Island, flora: Flora, crystals: Crystal[]) {
  const { rim, lip, surface, weather, boulder } = island
  const { stemRoots, leafAt, receptacle, stems, petalsBySpecies, centresByTile } = flora

  const grassRand = seeded(SEED + 6)
  const sow = (min: number, max: number) => min + grassRand() * (max - min)

  // Root to tip, packed closer toward the tip where it bends and where a
  // seed stalk swells into its head. x is -1 or 1 across, y how far along.
  const bladeGeometry = (() => {
    const steps = [0, 0.3, 0.52, 0.68, 0.8, 0.88, 0.95]
    const positions: number[] = []
    const uvs: number[] = []
    const indices: number[] = []

    for (const t of steps) {
      positions.push(-1, t, 0, 1, t, 0)
      uvs.push(0, t, 1, t)
    }

    positions.push(0, 1, 0)
    uvs.push(0.5, 1)

    for (let s = 0; s < steps.length - 1; s++) {
      const a = s * 2

      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }

    const last = (steps.length - 1) * 2
    indices.push(last, last + 1, last + 2)

    const geometry = new InstancedBufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
    geometry.setIndex(indices)

    return geometry
  })()

  // Somewhere on the crown, clear of the crystal's foot
  const crownAt = (from = 0.15, to = 0.85) => {
    for (let tries = 0; tries < 20; tries++) {
      const a = sow(0, Math.PI * 2)
      const r = rim(a) * Math.sqrt(sow(from, to))
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r

      if (Math.hypot(x, z) > GRASS_CLEAR.crystal + 0.1)
        return new Vector3(x, surface(x, z), z)
    }

    return new Vector3(GRASS_CLEAR.crystal + 0.3, surface(GRASS_CLEAR.crystal + 0.3, 0), 0)
  }

  const patch = (radius: [number, number]) => {
    const at = crownAt(0.12, 0.8)

    return { x: at.x, z: at.z, radius: sow(...radius) }
  }

  // Where things go, decided first, so the grass can thin out and darken
  // round them
  const bare = Array.from({ length: BARE.count }, () => patch(BARE.radius))
  const gaps = Array.from({ length: GAPS.count }, () => patch(GAPS.radius))
  const mown = Array.from({ length: MOWN.count }, () => patch([MOWN.radius, MOWN.radius]))
  const rosetteSpots = Array.from({ length: ROSETTES }, () => crownAt())
  const fernSpots = Array.from({ length: FERNS.count }, () => crownAt())
  const bushSpots = Array.from({ length: BUSHES.count }, () => crownAt(0.3, 0.75))
  const mushroomSpots = Array.from({ length: MUSHROOMS.groups }, () => crownAt(0.4, 0.9))
  const driftSpots = Array.from({ length: TINY_FLOWERS.drifts }, () => crownAt(0.2, 0.85))
  const tuftSpots = Array.from({ length: TALL_TUFTS.count }, () => crownAt(0.25, 0.9))

  // Things the grass darkens round, each with how far its shade reaches
  const shaders = [
    ...rosetteSpots.map(at => ({ at, reach: 0.12, strength: CONTACT.cover })),
    ...fernSpots.map(at => ({ at, reach: 0.12, strength: CONTACT.cover })),
    ...bushSpots.map(at => ({ at, reach: BUSHES.radius * 1.4, strength: CONTACT.cover * 1.3 })),
    ...mushroomSpots.map(at => ({ at, reach: 0.12, strength: CONTACT.cover })),
    ...tuftSpots.map(at => ({ at, reach: 0.1, strength: CONTACT.tufts })),
    ...stemRoots.map(at => ({ at, reach: 0.1, strength: CONTACT.cover * 0.7 })),
  ]

  const inside = (spots: { x: number, z: number, radius: number }[], x: number, z: number) =>
    spots.some(spot => Math.hypot(spot.x - x, spot.z - z) < spot.radius)

  // A clump's turf family, weighted
  function turf(roll = grassRand()) {
    let pick = roll

    for (const kind of TURF) {
      pick -= kind.weight

      if (pick <= 0)
        return kind.tone
    }

    return TURF[TURF.length - 1].tone
  }

  const clumps = Array.from({ length: GRASS.clumps }, () => {
    const a = sow(0, Math.PI * 2)
    const r = rim(a) * Math.sqrt(grassRand()) * 0.97
    const heading = sow(0, Math.PI * 2)

    return {
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      lean: [Math.cos(heading), Math.sin(heading)] as [number, number],
      bend: sow(0.15, 0.55),
      scale: sow(0.7, 1.3),
      tone: turf(),
    }
  })

  interface Blade {
    x: number
    z: number
    facing: number
    height: number
    width: number
    lean: [number, number]
    droop: number
    tone: number[]
    contact: number
    stalk: boolean
    phase: number
  }

  const blades: Blade[] = []

  // How dark a blade's root sits: the crystal's foot, things on the ground,
  // and the very rim where the turf turns over
  function contactAt(x: number, z: number, edge: number) {
    const fromAxis = Math.hypot(x, z)
    let shade = CONTACT.foot * (1 - Math.min(1, Math.max(0, (fromAxis - GRASS_CLEAR.crystal) / 0.45)))

    for (const thing of shaders) {
      const d = Math.hypot(thing.at.x - x, thing.at.z - z)

      if (d < thing.reach)
        shade = Math.max(shade, thing.strength * (1 - d / thing.reach))
    }

    shade = Math.max(shade, CONTACT.rim * Math.max(0, (edge - 0.9) / 0.1))

    return Math.min(0.85, shade)
  }

  function jitterTone(tone: number[]) {
    const vary = sow(-GRASS_VARY, GRASS_VARY)

    return tone.map(t => t * (1 + vary))
  }

  function nearestRoot(x: number, z: number) {
    let best = Infinity

    for (const root of stemRoots)
      best = Math.min(best, Math.hypot(root.x - x, root.z - z))

    return best
  }

  // How far a blade may droop. Its spine leaves the root going up and only
  // comes down as it reaches out, so the tip can hang below the root only if
  // the blade is past the crown's edge by the time it is back down at root
  // height. Anything that can't make it keeps its tip above the ground.
  function overhang(x: number, z: number, height: number, lean: [number, number], wanted: number) {
    const angle = Math.atan2(z, x)
    const toEdge = lip(angle) - Math.hypot(x, z) + RIM_GRASS.clear
    const reach = (lean[0] * Math.cos(angle) + lean[1] * Math.sin(angle)) * height
    const upright = 1 - 0.45 * Math.min(1, lean[0] ** 2 + lean[1] ** 2)

    if (reach <= toEdge)
      return Math.min(wanted, upright - 0.05)

    // The spine is back at root height at t = 1.1 / (1.1 - tip), tip being
    // the tip's height against the blade's, and t squared of the reach out
    const lowest = 1.1 - 1.1 / Math.sqrt(toEdge / reach)

    return Math.min(wanted, upright - lowest)
  }

  for (let tries = 0; blades.length < GRASS.count && tries < GRASS.count * 3; tries++) {
    const clumped = grassRand() < GRASS.clumped
    const clump = clumps[Math.floor(grassRand() * clumps.length)]
    let x: number
    let z: number

    if (clumped) {
      // A rough gaussian round the clump's centre
      const a = sow(0, Math.PI * 2)
      const r = GRASS.spread * Math.sqrt(-2 * Math.log(Math.max(1e-4, grassRand())))

      x = clump.x + Math.cos(a) * r
      z = clump.z + Math.sin(a) * r
    }
    else {
      const a = sow(0, Math.PI * 2)
      const r = rim(a) * Math.sqrt(grassRand())

      x = Math.cos(a) * r
      z = Math.sin(a) * r
    }

    const angle = Math.atan2(z, x)
    const edge = Math.hypot(x, z) / rim(angle)
    const fromAxis = Math.hypot(x, z)

    if (edge > 1 || fromAxis > lip(angle) - RIM_GRASS.inset || fromAxis < GRASS_CLEAR.crystal || inside(bare, x, z) || inside(gaps, x, z))
      continue

    // Short round the crystal's foot, the stems and the mown stretches, long
    // toward the rim
    let height = sow(GRASS.height[0], GRASS.height[1]) * (clumped ? clump.scale : sow(0.5, 0.9))
    height *= lerp(0.45, 1, Math.min(1, (fromAxis - GRASS_CLEAR.crystal) / (GRASS_CLEAR.short - GRASS_CLEAR.crystal)))
    height *= lerp(0.5, 1, Math.min(1, nearestRoot(x, z) / GRASS_CLEAR.stems))

    if (inside(mown, x, z))
      height *= MOWN.height

    const rimward = Math.max(0, (edge - RIM_GRASS.from) / (1 - RIM_GRASS.from))
    const out: [number, number] = [Math.cos(angle), Math.sin(angle)]
    const lean: [number, number] = clumped
      ? [lerp(clump.lean[0], out[0], rimward), lerp(clump.lean[1], out[1], rimward)]
      : [Math.cos(sow(0, Math.PI * 2)), Math.sin(sow(0, Math.PI * 2))]
    const bend = (clumped ? clump.bend : sow(0.1, 0.5)) + rimward * 0.4
    const leaning: [number, number] = [lean[0] * bend, lean[1] * bend]

    height *= lerp(1, RIM_GRASS.length, rimward)

    blades.push({
      x,
      z,
      facing: sow(0, Math.PI * 2),
      height,
      width: sow(GRASS.width[0], GRASS.width[1]),
      lean: leaning,
      droop: overhang(x, z, height, leaning, rimward * RIM_GRASS.droop),
      tone: jitterTone(clumped ? clump.tone : turf()),
      contact: contactAt(x, z, edge),
      stalk: false,
      phase: sow(0, Math.PI * 2),
    })
  }

  // A blade at a spot on the crown or the rim, for the hand made groups
  function bladeAt(x: number, z: number, height: number, width: number, lean: [number, number], droop: number, tone: number[], stalk = false) {
    const edge = Math.hypot(x, z) / rim(Math.atan2(z, x))

    blades.push({ x, z, facing: sow(0, Math.PI * 2), height, width, lean, droop, tone: jitterTone(tone), contact: contactAt(x, z, edge), stalk, phase: sow(0, Math.PI * 2) })
  }

  // Tall tufts, standing well above the rest
  for (const at of tuftSpots) {
    const tone = turf()

    for (let i = 0; i < TALL_TUFTS.blades; i++) {
      const a = sow(0, Math.PI * 2)
      const r = sow(0, 0.05)
      const heading = sow(0, Math.PI * 2)
      const bend = sow(0.1, 0.4)

      bladeAt(at.x + Math.cos(a) * r, at.z + Math.sin(a) * r, sow(...TALL_TUFTS.height), sow(0.012, 0.018), [Math.cos(heading) * bend, Math.sin(heading) * bend], 0, tone)
    }
  }

  // Seed stalks, a few next to the tufts and a few on their own
  for (let i = 0; i < SEED_STALKS.count; i++) {
    const at = i % 2 ? tuftSpots[i % tuftSpots.length] : crownAt()
    const heading = sow(0, Math.PI * 2)
    const bend = sow(0.05, 0.25)

    bladeAt(at.x + sow(-0.04, 0.04), at.z + sow(-0.04, 0.04), sow(...SEED_STALKS.height), 0.006, [Math.cos(heading) * bend, Math.sin(heading) * bend], 0, [1, 1, 1], true)
  }

  // Thick tufts on the crown's edge, arching out and over it
  for (let i = 0; i < RIM_TUFTS.count; i++) {
    const a = sow(0, Math.PI * 2)
    const tone = turf()
    const droop = sow(...RIM_TUFTS.droop)

    for (let k = 0; k < RIM_TUFTS.blades; k++) {
      const b = a + sow(-0.06, 0.06)
      const r = lip(b) * sow(0.92, 0.98) - RIM_GRASS.inset
      const x = Math.cos(b) * r
      const z = Math.sin(b) * r
      const height = sow(...RIM_TUFTS.height)
      const lean: [number, number] = [Math.cos(b) * RIM_TUFTS.lean, Math.sin(b) * RIM_TUFTS.lean]

      bladeAt(x, z, height, sow(...RIM_TUFTS.width), lean, overhang(x, z, height, lean, droop * sow(0.85, 1.15)), tone)
    }
  }

  // The fringe, on a stream of its own so nothing sown after it moves. How
  // long it grows swells and falls round the island on a few sines, and
  // where it is shortest half of it is missing, so the rock shows through
  // in places instead of wearing an even skirt.
  const fringeRand = seeded(SEED + 8)
  const fray = (min: number, max: number) => min + fringeRand() * (max - min)
  const swells = [1, 2.3, 3.7].map(rate => ({ rate: Math.round(FRINGE.runs * rate), phase: fray(0, Math.PI * 2) }))

  for (let i = 0; i < FRINGE.count; i++) {
    const a = fray(0, Math.PI * 2)
    const grown = 0.5 + swells.reduce((sum, swell, k) => sum + Math.sin(a * swell.rate + swell.phase) / (k + 1), 0) * 0.3
    const r = lip(a) - RIM_GRASS.inset - FRINGE.back * fray(0, 1) ** 2
    const heading = a + fray(-FRINGE.splay, FRINGE.splay)
    const leanBy = fray(...FRINGE.lean)
    const height = fray(...FRINGE.height) * lerp(0.6, 1.5, Math.min(1, Math.max(0, grown)))
    const width = fray(...FRINGE.width)
    const droop = fray(...FRINGE.droop)
    const tone = turf(fringeRand())

    if (fringeRand() < FRINGE.thin * (1 - Math.min(1, Math.max(0, grown * 1.6))))
      continue

    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    const lean: [number, number] = [Math.cos(heading) * leanBy, Math.sin(heading) * leanBy]

    blades.push({
      x,
      z,
      facing: a + Math.PI / 2 + fray(-0.5, 0.5),
      height,
      width,
      lean,
      droop: overhang(x, z, height, lean, droop),
      tone: tone.map(t => t * (1 + fray(-GRASS_VARY, GRASS_VARY))),
      contact: contactAt(x, z, Math.hypot(x, z) / rim(a)),
      stalk: false,
      phase: fray(0, Math.PI * 2),
    })
  }

  const bladeAttribute = (size: number, values: (blade: Blade) => number[]) =>
    new InstancedBufferAttribute(new Float32Array(blades.flatMap(values)), size)

  bladeGeometry.setAttribute('aRoot', bladeAttribute(3, b => [b.x, surface(b.x, b.z) - 0.01, b.z]))
  bladeGeometry.setAttribute('aShape', bladeAttribute(4, b => [b.facing, b.height, b.width, b.droop]))
  bladeGeometry.setAttribute('aLean', bladeAttribute(2, b => b.lean))
  bladeGeometry.setAttribute('aSway', bladeAttribute(2, b => [b.phase, b.contact]))
  bladeGeometry.setAttribute('aTone', bladeAttribute(3, b => b.tone))
  bladeGeometry.setAttribute('aKind', bladeAttribute(1, b => [b.stalk ? 1 : 0]))
  bladeGeometry.instanceCount = blades.length

  // ── Ground cover ──
  // Rosettes of round and lobed leaves lying on the moss, fern sprays
  // arching up, bushes, mushrooms, tiny flowers in drifts, and pebbles half
  // sunk in, most of them near the rim and round the cluster
  const ROSETTE_TILES = [7, 3]
  const FERN_TILE = 5
  const BUSH_TILES = [1, 6]

  rosetteSpots.forEach((at, i) => {
    const count = 4 + Math.floor(grassRand() * 3)
    const size = sow(0.06, 0.11)
    const tile = ROSETTE_TILES[i % ROSETTE_TILES.length]

    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + sow(-0.3, 0.3)

      leafAt(at.clone(), new Vector3(Math.cos(a), sow(0.12, 0.35), Math.sin(a)), size * sow(0.8, 1.2), tile)
    }
  })

  fernSpots.forEach((at, i) => {
    const big = i < FERNS.big
    const fronds = big ? 7 : 4

    for (let k = 0; k < fronds; k++) {
      const a = (k / fronds) * Math.PI * 2 + sow(-0.3, 0.3)

      leafAt(at.clone(), new Vector3(Math.cos(a) * 0.6, sow(0.7, 1.1), Math.sin(a) * 0.6), big ? sow(0.32, 0.46) : sow(0.16, 0.26), FERN_TILE)
    }
  })

  // A bush is a dome of leaves pointing out from a centre a little above the
  // ground, dense enough to print as one rounded shape
  bushSpots.forEach((at, i) => {
    const centre = at.clone().add(new Vector3(0, BUSHES.radius * 0.6, 0))

    for (let k = 0; k < BUSHES.leaves; k++) {
      const y = sow(-0.2, 1)
      const a = sow(0, Math.PI * 2)
      const out = new Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y))
      const point = centre.clone().addScaledVector(out, BUSHES.radius * sow(0.3, 0.75))

      leafAt(point, out.clone(), sow(0.1, 0.16), BUSH_TILES[(i + k) % BUSH_TILES.length])
    }
  })

  // Mushrooms in small groups: a cap and a stem each, instanced
  const capMatrices: Matrix4[] = []
  const mushroomStemMatrices: Matrix4[] = []

  for (const spot of mushroomSpots) {
    const count = Math.round(sow(MUSHROOMS.each[0], MUSHROOMS.each[1]))

    for (let i = 0; i < count; i++) {
      const x = spot.x + sow(-0.08, 0.08)
      const z = spot.z + sow(-0.08, 0.08)
      const size = sow(0.035, 0.06)
      const tall = size * sow(1, 1.8)
      const foot = surface(x, z)
      const tilt = new Quaternion().setFromEuler(new Euler(sow(-0.2, 0.2), 0, sow(-0.2, 0.2)))

      mushroomStemMatrices.push(new Matrix4().compose(new Vector3(x, foot, z), tilt, new Vector3(size * 0.25, tall, size * 0.25)))
      capMatrices.push(new Matrix4().compose(new Vector3(x, foot + tall, z), tilt, new Vector3(size, size * 0.6, size)))
    }
  }

  // Tiny flowers gathered into drifts
  for (const drift of driftSpots) {
    for (let i = 0; i < TINY_FLOWERS.each; i++) {
      const a = sow(0, Math.PI * 2)
      const r = TINY_FLOWERS.spread * Math.sqrt(grassRand())
      const at = new Vector3(drift.x + Math.cos(a) * r, 0, drift.z + Math.sin(a) * r)
      const size = sow(0.04, 0.07)
      const facing = new Vector3(sow(-0.3, 0.3), 1, sow(-0.3, 0.3)).normalize()
      const towards = new Quaternion().setFromUnitVectors(UP, facing)
      const colour = Math.floor(grassRand() * PETAL_TONES.length)
      const petals = 5

      const moss = surface(at.x, at.z)

      at.y = moss + sow(0.03, 0.08)

      // A hair of a stalk from the moss up to the head, and the swelling the
      // head sits on. They were heads hanging in the grass with nothing
      // under them.
      const reach = at.y - moss + 0.02
      const stalk = new CylinderGeometry(TINY_STALK, TINY_STALK, reach, 4, 1)

      stems.push(stalk.translate(at.x, at.y - reach / 2, at.z))
      stems.push(receptacle(at, facing, size, TINY_STALK))

      for (let k = 0; k < petals; k++) {
        const spin = new Quaternion().setFromAxisAngle(UP, (k / petals) * Math.PI * 2 + sow(-0.2, 0.2))
        const tilt = new Quaternion().setFromAxisAngle(X_AXIS, sow(1.1, 1.35))

        petalsBySpecies.get('tiny')!.push({
          matrix: new Matrix4().compose(at, towards.clone().multiply(spin).multiply(tilt), new Vector3().setScalar(size)),
          colour,
        })
      }

      centresByTile.get(0)!.push({
        matrix: new Matrix4().compose(at.clone().addScaledVector(facing, size * 0.05), towards, new Vector3().setScalar(size * 0.5)),
        colour,
      })
    }
  }

  // Pebbles: three shapes, instanced, half sunk. Near the rim and round the
  // foot of the cluster, where things would have rolled and settled.
  const pebbleShapes = [0.9, 0.6, 1.3].map(squash => weather(boulder(new Vector3(), 1, squash)))
  const pebbleMatrices: Matrix4[][] = pebbleShapes.map(() => [])

  for (let i = 0; i < PEBBLES; i++) {
    let x: number
    let z: number

    if (i % 3 === 0) {
      const piece = crystals[1 + Math.floor(grassRand() * (crystals.length - 1))]

      x = piece.position[0] + sow(-0.2, 0.2)
      z = piece.position[2] + sow(-0.2, 0.2)
    }
    else {
      const a = sow(0, Math.PI * 2)
      const r = rim(a) * sow(0.75, 0.98)

      x = Math.cos(a) * r
      z = Math.sin(a) * r
    }

    // A few stones big enough to show a lit top and a shaded side
    const size = sow(0.015, 0.05) * (grassRand() < 0.12 ? 2.4 : 1)

    pebbleMatrices[i % pebbleShapes.length].push(new Matrix4().compose(
      new Vector3(x, surface(x, z) - size * 0.4, z),
      new Quaternion().setFromEuler(new Euler(sow(0, Math.PI), sow(0, Math.PI), sow(0, Math.PI))),
      new Vector3().setScalar(size),
    ))
  }

  // Outcrops where the bare patches are: the rock breaking up through
  const outcropGeometry = weather(mergeGeometries(bare.map((spot) => {
    const y = surface(spot.x, spot.z)

    return boulder(new Vector3(spot.x, y, spot.z), spot.radius * 0.9, 0.55)
  })))

  return {
    bladeGeometry,
    capMatrices,
    mushroomStemMatrices,
    pebbleShapes,
    pebbleMatrices,
    outcropGeometry,
  }
}

export type Grass = ReturnType<typeof buildGrass>
